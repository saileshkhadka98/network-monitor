import logging
from django.core.mail import send_mail
from django.conf import settings
from .models import HostCheckLog, Alert

logger = logging.getLogger(__name__)

FAILURE_THRESHOLD = 3  # consecutive failures before alerting


def record_check_and_alert(host, is_up, response_time, status_code):
    """
    Saves a HostCheckLog entry and handles alert logic:
    - Alerts once after FAILURE_THRESHOLD consecutive failures.
    - Sends a recovery notice when an alerting host comes back up.
    - Never duplicates alerts while a host stays down.
    """
    log = HostCheckLog.objects.create(
        host=host,
        is_up=is_up,
        response_time_ms=response_time,
        status_code=status_code,
    )

    if is_up:
        if host.is_alerting:
            _notify(host, Alert.RECOVERED)
            host.is_alerting = False
            host.save(update_fields=['is_alerting'])
    else:
        if not host.is_alerting:
            recent_logs = list(host.logs.all()[:FAILURE_THRESHOLD])
            if len(recent_logs) == FAILURE_THRESHOLD and all(not l.is_up for l in recent_logs):
                _notify(host, Alert.DOWN)
                host.is_alerting = True
                host.save(update_fields=['is_alerting'])

    return log


def _notify(host, alert_type):
    target = host.ip_address if host.check_type == 'PING' else host.url

    if alert_type == Alert.DOWN:
        subject = f"[ALERT] {host.name} is DOWN"
        message = (
            f"Host: {host.name}\n"
            f"Target: {target}\n"
            f"Check type: {host.check_type}\n\n"
            f"This host has failed {FAILURE_THRESHOLD} consecutive checks and is considered DOWN.\n"
            f"Please investigate."
        )
    else:
        subject = f"[RECOVERED] {host.name} is back UP"
        message = (
            f"Host: {host.name}\n"
            f"Target: {target}\n\n"
            f"This host has recovered and is now responding normally."
        )

    # Record the alert first, so it is kept even if the email fails
    Alert.objects.create(host=host, alert_type=alert_type, message=message)
    logger.warning(f"{alert_type} alert recorded for {host.name}")
    _send_email(subject, message)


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