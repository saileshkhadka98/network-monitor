import logging
from django.core.mail import send_mail
from django.conf import settings
from .models import HostCheckLog


logger = logging.getLogger(__name__)

FAILURE_THRESHOLD = 3  # number of consecutive failures before alerting


def record_check_and_alert(host, is_up, response_time, status_code):
    """
    Saves a HostCheckLog entry and handles alert logic:
    - Sends an email once a host has failed FAILURE_THRESHOLD checks in a row.
    - Sends a recovery email once a previously-alerting host comes back up.
    - Never sends duplicate alerts while a host remains down.
    """
    log = HostCheckLog.objects.create(
        host=host,
        is_up=is_up,
        response_time_ms=response_time,
        status_code=status_code
    )

    if is_up:
        if host.is_alerting:
            _send_recovery_email(host)
            host.is_alerting = False
            host.save(update_fields=['is_alerting'])
    else:
        if not host.is_alerting:
            recent_logs = host.logs.all()[:FAILURE_THRESHOLD]
            if len(recent_logs) == FAILURE_THRESHOLD and all(not l.is_up for l in recent_logs):
                _send_down_alert(host)
                host.is_alerting = True
                host.save(update_fields=['is_alerting'])

    return log


def _send_down_alert(host):
    target = host.ip_address if host.check_type == 'PING' else host.url
    subject = f"[ALERT] {host.name} is DOWN"
    message = (
        f"Host: {host.name}\n"
        f"Target: {target}\n"
        f"Check type: {host.check_type}\n\n"
        f"This host has failed {FAILURE_THRESHOLD} consecutive checks and is considered DOWN.\n"
        f"Please investigate."
    )
    _send_email(subject, message)
    logger.warning(f"ALERT sent: {host.name} is DOWN")


def _send_recovery_email(host):
    target = host.ip_address if host.check_type == 'PING' else host.url
    subject = f"[RECOVERED] {host.name} is back UP"
    message = (
        f"Host: {host.name}\n"
        f"Target: {target}\n\n"
        f"This host has recovered and is now responding normally."
    )
    _send_email(subject, message)
    logger.info(f"Recovery notice sent: {host.name} is back UP")


def _send_email(subject, message):
    try:
        send_mail(
            subject=subject,
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[settings.ALERT_RECIPIENT_EMAIL],
            fail_silently=False,
        )
    except Exception as e:
        logger.error(f"Failed to send alert email: {e}")