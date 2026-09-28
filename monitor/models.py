from django.db import models
from django.core.exceptions import ValidationError


class Host(models.Model):
    CHECK_TYPE_CHOICES = [
        ('PING', 'ICMP Ping'),
        ('HTTP', 'HTTP/HTTPS'),
    ]

    name = models.CharField(max_length=100)
    ip_address = models.CharField(max_length=100, blank=True, null=True)
    check_type = models.CharField(max_length=10, choices=CHECK_TYPE_CHOICES, default='PING')
    url = models.URLField(max_length=255, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    is_alerting = models.BooleanField(default=False)  # True once alert sent for current outage — prevents spam

    def clean(self):
        if self.check_type == 'PING' and not self.ip_address:
            raise ValidationError({'ip_address': 'IP address is required for PING checks.'})
        if self.check_type == 'HTTP' and not self.url:
            raise ValidationError({'url': 'URL is required for HTTP checks.'})

    def __str__(self):
        target = self.ip_address if self.check_type == 'PING' else self.url
        return f"{self.name} ({target})"


class HostCheckLog(models.Model):
    host = models.ForeignKey(Host, related_name='logs', on_delete=models.CASCADE)
    is_up = models.BooleanField()
    response_time_ms = models.FloatField(null=True, blank=True)
    status_code = models.IntegerField(null=True, blank=True)
    checked_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-checked_at']

    def __str__(self):
        status = "UP" if self.is_up else "DOWN"
        return f"{self.host.name} - {status} @ {self.checked_at}"