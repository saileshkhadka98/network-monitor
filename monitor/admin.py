from django.contrib import admin
from .models import Host, HostCheckLog, Alert

admin.site.register(Host)
admin.site.register(HostCheckLog)
admin.site.register(Alert)