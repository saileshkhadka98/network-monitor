from rest_framework import serializers
from .models import Host, HostCheckLog, Alert
from .stats import get_host_status

HOST_FIELDS = [
    'id', 'name', 'ip_address', 'check_type', 'url',
    'device_type', 'location', 'description', 'is_active', 'created_at',
]
STATUS_FIELDS = ['status', 'last_checked', 'last_response_time_ms']
DETAIL_LOG_LIMIT = 50


def _validate_check_target(serializer, data):
    # Fall back to existing instance values on partial updates (PATCH)
    instance = serializer.instance
    check_type = data.get('check_type', getattr(instance, 'check_type', 'PING'))
    ip_address = data.get('ip_address', getattr(instance, 'ip_address', None))
    url = data.get('url', getattr(instance, 'url', None))

    if check_type == 'PING' and not ip_address:
        raise serializers.ValidationError({'ip_address': 'Required for PING checks.'})
    if check_type == 'HTTP' and not url:
        raise serializers.ValidationError({'url': 'Required for HTTP checks.'})
    return data


class HostCheckLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = HostCheckLog
        fields = ['id', 'is_up', 'response_time_ms', 'status_code', 'checked_at']


class AlertSerializer(serializers.ModelSerializer):
    host_name = serializers.CharField(source='host.name', read_only=True)

    class Meta:
        model = Alert
        fields = ['id', 'host', 'host_name', 'alert_type', 'message', 'created_at']


class HostBaseSerializer(serializers.ModelSerializer):
    status = serializers.SerializerMethodField()
    last_checked = serializers.SerializerMethodField()
    last_response_time_ms = serializers.SerializerMethodField()

    def get_status(self, obj):
        return get_host_status(obj)

    def get_last_checked(self, obj):
        log = obj.logs.first()
        return serializers.DateTimeField().to_representation(log.checked_at) if log else None

    def get_last_response_time_ms(self, obj):
        log = obj.logs.first()
        return log.response_time_ms if log else None

    def validate(self, data):
        return _validate_check_target(self, data)


class HostSerializer(HostBaseSerializer):
    class Meta:
        model = Host
        fields = HOST_FIELDS + STATUS_FIELDS


class HostDetailSerializer(HostBaseSerializer):
    uptime_percentage = serializers.SerializerMethodField()
    logs = serializers.SerializerMethodField()

    class Meta:
        model = Host
        fields = HOST_FIELDS + STATUS_FIELDS + ['uptime_percentage', 'logs']

    def get_uptime_percentage(self, obj):
        logs = obj.logs.all()[:20]
        if not logs:
            return None
        up_count = sum(1 for log in logs if log.is_up)
        return round((up_count / len(logs)) * 100, 1)

    def get_logs(self, obj):
        recent = obj.logs.all()[:DETAIL_LOG_LIMIT]
        return HostCheckLogSerializer(recent, many=True).data