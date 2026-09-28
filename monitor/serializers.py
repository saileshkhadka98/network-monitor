from rest_framework import serializers
from .models import Host, HostCheckLog


class HostCheckLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = HostCheckLog
        fields = ['id', 'is_up', 'response_time_ms', 'status_code', 'checked_at']


class HostSerializer(serializers.ModelSerializer):
    class Meta:
        model = Host
        fields = ['id', 'name', 'ip_address', 'check_type', 'url', 'created_at']

    def validate(self, data):
        # Fall back to existing instance values on partial updates (PATCH)
        check_type = data.get('check_type', getattr(self.instance, 'check_type', 'PING'))
        ip_address = data.get('ip_address', getattr(self.instance, 'ip_address', None))
        url = data.get('url', getattr(self.instance, 'url', None))

        if check_type == 'PING' and not ip_address:
            raise serializers.ValidationError({'ip_address': 'Required for PING checks.'})
        if check_type == 'HTTP' and not url:
            raise serializers.ValidationError({'url': 'Required for HTTP checks.'})

        return data


class HostDetailSerializer(serializers.ModelSerializer):
    logs = HostCheckLogSerializer(many=True, read_only=True)
    uptime_percentage = serializers.SerializerMethodField()

    class Meta:
        model = Host
        fields = ['id', 'name', 'ip_address', 'check_type', 'url', 'created_at', 'uptime_percentage', 'logs']

    def get_uptime_percentage(self, obj):
        logs = obj.logs.all()[:20]
        if not logs:
            return None
        up_count = sum(1 for log in logs if log.is_up)
        return round((up_count / len(logs)) * 100, 1)

    def validate(self, data):
        check_type = data.get('check_type', getattr(self.instance, 'check_type', 'PING'))
        ip_address = data.get('ip_address', getattr(self.instance, 'ip_address', None))
        url = data.get('url', getattr(self.instance, 'url', None))

        if check_type == 'PING' and not ip_address:
            raise serializers.ValidationError({'ip_address': 'Required for PING checks.'})
        if check_type == 'HTTP' and not url:
            raise serializers.ValidationError({'url': 'Required for HTTP checks.'})

        return data