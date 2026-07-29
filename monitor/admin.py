from django.contrib import admin
from .models import Host, PingLog

admin.site.register(Host)
admin.site.register(PingLog)