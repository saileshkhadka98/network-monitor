import logging
from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.interval import IntervalTrigger
from django_apscheduler.jobstores import DjangoJobStore
from django.db import close_old_connections
logging.basicConfig(level=logging.INFO)

logger = logging.getLogger(__name__)


def check_all_hosts_job():
    """Runs on a schedule — pings every registered host and logs the result."""
    from .models import Host, PingLog
    from .ping_utils import check_host
    from django.db import close_old_connections

    close_old_connections()

    hosts = Host.objects.all()
    for host in hosts:
        is_up, response_time = check_host(host.ip_address)
        PingLog.objects.create(
            host=host,
            is_up=is_up,
            response_time_ms=response_time
        )
        logger.info(f"[Scheduled Check] {host.name} ({host.ip_address}) - {'UP' if is_up else 'DOWN'}")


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