from datetime import timedelta
from django.db.models import Avg, Count, Q
from django.utils import timezone
from .alerts import FAILURE_THRESHOLD
from .models import Host, HostCheckLog, Alert


def get_host_status(host):
    """
    ONLINE  - latest check passed
    WARNING - 1 to (threshold - 1) consecutive failures
    OFFLINE - threshold or more consecutive failures (same rule that triggers the alert)
    UNKNOWN - no checks yet
    """
    recent = list(host.logs.all()[:FAILURE_THRESHOLD])
    if not recent:
        return 'UNKNOWN'
    if recent[0].is_up:
        return 'ONLINE'

    failures = 0
    for log in recent:
        if log.is_up:
            break
        failures += 1
    return 'OFFLINE' if failures >= FAILURE_THRESHOLD else 'WARNING'


def _window_stats(host, since):
    agg = host.logs.filter(checked_at__gte=since).aggregate(
        total=Count('id'),
        up=Count('id', filter=Q(is_up=True)),
        avg=Avg('response_time_ms', filter=Q(is_up=True)),
    )
    total = agg['total']
    return {
        'uptime': round(agg['up'] / total * 100, 2) if total else None,
        'avg_response_ms': round(agg['avg'], 2) if agg['avg'] is not None else None,
        'failed_checks': total - agg['up'],
    }


def get_host_stats(host):
    now = timezone.now()
    since_7d = now - timedelta(days=7)
    day = _window_stats(host, now - timedelta(hours=24))
    week = _window_stats(host, since_7d)
    last_failure = host.logs.filter(is_up=False).first()

    return {
        'host_id': host.id,
        'host_name': host.name,
        'status': get_host_status(host),
        'uptime_24h': day['uptime'],
        'uptime_7d': week['uptime'],
        'avg_response_ms_24h': day['avg_response_ms'],
        'avg_response_ms_7d': week['avg_response_ms'],
        'failed_checks_24h': day['failed_checks'],
        'failed_checks_7d': week['failed_checks'],
        'incidents_7d': host.alerts.filter(alert_type=Alert.DOWN, created_at__gte=since_7d).count(),
        'last_failure': last_failure.checked_at if last_failure else None,
    }


def get_summary():
    since = timezone.now() - timedelta(hours=24)
    active_hosts = Host.objects.filter(is_active=True)

    counts = {'ONLINE': 0, 'WARNING': 0, 'OFFLINE': 0, 'UNKNOWN': 0}
    for host in active_hosts:
        counts[get_host_status(host)] += 1

    agg = HostCheckLog.objects.filter(host__is_active=True, checked_at__gte=since).aggregate(
        total=Count('id'),
        up=Count('id', filter=Q(is_up=True)),
    )
    overall = round(agg['up'] / agg['total'] * 100, 2) if agg['total'] else None

    top_failing = (
        active_hosts
        .annotate(failures=Count('logs', filter=Q(logs__is_up=False, logs__checked_at__gte=since)))
        .filter(failures__gt=0)
        .order_by('-failures')[:5]
    )

    return {
        'total_hosts': active_hosts.count(),
        'online': counts['ONLINE'],
        'warning': counts['WARNING'],
        'offline': counts['OFFLINE'],
        'unknown': counts['UNKNOWN'],
        'inactive_hosts': Host.objects.filter(is_active=False).count(),
        'overall_uptime_24h': overall,
        'top_failing_hosts': [
            {'id': h.id, 'name': h.name, 'failed_checks_24h': h.failures} for h in top_failing
        ],
    }