from django.urls import path
from . import views

urlpatterns = [
    path('summary/', views.summary, name='summary'),
    path('alerts/', views.AlertListView.as_view(), name='alert-list'),
    path('hosts/', views.HostListCreateView.as_view(), name='host-list'),
    path('hosts/check-all/', views.check_all, name='check-all'),
    path('hosts/<int:pk>/', views.HostDetailView.as_view(), name='host-detail'),
    path('hosts/<int:pk>/stats/', views.host_stats, name='host-stats'),
    path('hosts/<int:pk>/check/', views.check_now, name='check-now'),
]