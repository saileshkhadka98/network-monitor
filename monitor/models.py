from django.db import models

class Host(models.Model):
    name = models.CharField(max_length=100)
    ip_address = models.CharField(max_length=100)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.name} ({self.ip_address})"


class PingLog(models.Model):
    host = models.ForeignKey(Host, related_name='logs', on_delete=models.CASCADE)
    is_up = models.BooleanField()
    response_time_ms = models.FloatField(null=True, blank=True)
    checked_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-checked_at']

    def __str__(self):
        status = "UP" if self.is_up else "DOWN"
        return f"{self.host.name} - {status} @ {self.checked_at}"
