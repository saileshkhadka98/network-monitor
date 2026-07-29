from rest_framework import serializers
from .models import Host, PingLog

class PingLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = PingLog
        fields = ['id', 'is_up', 'response_time_ms', 'checked_at']


class HostSerializer(serializers.ModelSerializer):
    class Meta:
        model = Host
        fields = ['id', 'name', 'ip_address', 'created_at']


class HostDetailSerializer(serializers.ModelSerializer):
    logs = PingLogSerializer(many=True, read_only=True)
    uptime_percentage = serializers.SerializerMethodField()

    class Meta:
        model = Host
        fields = ['id', 'name', 'ip_address', 'created_at', 'uptime_percentage', 'logs']

    def get_uptime_percentage(self, obj):
        logs = obj.logs.all()[:20]
        if not logs:
            return None
        up_count = sum(1 for log in logs if log.is_up)
        return round((up_count / len(logs)) * 100, 1)