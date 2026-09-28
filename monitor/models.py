from django.db import models
from django.core.exceptions import ValidationError


class Host(models.Model):
    CHECK_TYPE_CHOICES = [
        ('PING', 'ICMP Ping'),
        ('HTTP', 'HTTP/HTTPS'),
    ]
    DEVICE_TYPE_CHOICES = [
        ('ROUTER', 'Router'),
        ('SWITCH', 'Switch'),
        ('SERVER', 'Server'),
        ('DNS', 'DNS'),
        ('WEB', 'Web Service'),
        ('API', 'API'),
        ('OTHER', 'Other'),
    ]

    name = models.CharField(max_length=100)
    ip_address = models.CharField(max_length=100, blank=True, null=True)
    check_type = models.CharField(max_length=10, choices=CHECK_TYPE_CHOICES, default='PING')
    url = models.URLField(max_length=255, blank=True, null=True)
    device_type = models.CharField(max_length=10, choices=DEVICE_TYPE_CHOICES, default='OTHER')
    location = models.CharField(max_length=100, blank=True, default='')
    description = models.TextField(blank=True, default='')
    is_active = models.BooleanField(default=True)  # inactive hosts are skipped by scheduled/bulk checks
    is_alerting = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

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


class Alert(models.Model):
    DOWN = 'DOWN'
    RECOVERED = 'RECOVERED'
    ALERT_TYPE_CHOICES = [
        (DOWN, 'Host Down'),
        (RECOVERED, 'Host Recovered'),
    ]

    host = models.ForeignKey(Host, related_name='alerts', on_delete=models.CASCADE)
    alert_type = models.CharField(max_length=10, choices=ALERT_TYPE_CHOICES)
    message = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.alert_type} - {self.host.name} @ {self.created_at}"