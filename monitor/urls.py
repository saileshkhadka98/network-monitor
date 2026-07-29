from django.urls import path
from . import views

urlpatterns = [
    path('hosts/', views.HostListCreateView.as_view(), name='host-list'),
    path('hosts/<int:pk>/', views.HostDetailView.as_view(), name='host-detail'),
    path('hosts/<int:pk>/check/', views.check_now, name='check-now'),
    path('hosts/check-all/', views.check_all, name='check-all'),
]