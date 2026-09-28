from django.contrib import admin
from .models import Host, HostCheckLog

admin.site.register(Host)
admin.site.register(HostCheckLog)