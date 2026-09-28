import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.interval import IntervalTrigger
from django_apscheduler.jobstores import DjangoJobStore


def check_all_hosts_job():
    from .models import Host
    from .ping_utils import run_check
    from .alerts import record_check_and_alert
    from django.db import close_old_connections

    close_old_connections()

    hosts = Host.objects.filter(is_active=True)
    for host in hosts:
        is_up, response_time, status_code = run_check(host)
        record_check_and_alert(host, is_up, response_time, status_code)
        logger.info(f"[Scheduled Check] {host.name} ({host.check_type}) - {'UP' if is_up else 'DOWN'}")


def start_scheduler():
    scheduler = BackgroundScheduler()
    scheduler.add_jobstore(DjangoJobStore(), "default")

    scheduler.add_job(
        check_all_hosts_job,
        trigger=IntervalTrigger(minutes=5),
        id="check_all_hosts_job",
        max_instances=1,
        replace_existing=True,
    )

    scheduler.start()
    logger.info("Scheduler started — pinging all hosts every 5 minutes.")