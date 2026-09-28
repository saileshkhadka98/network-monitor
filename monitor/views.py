from rest_framework import generics, status
from rest_framework.decorators import api_view
from rest_framework.response import Response
from .models import Host, Alert
from .serializers import HostSerializer, HostDetailSerializer, AlertSerializer
from .ping_utils import run_check
from .alerts import record_check_and_alert
from .stats import get_summary, get_host_stats


class HostListCreateView(generics.ListCreateAPIView):
    queryset = Host.objects.all().order_by('id')
    serializer_class = HostSerializer


class HostDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Host.objects.all()
    serializer_class = HostDetailSerializer


class AlertListView(generics.ListAPIView):
    """Latest 50 alerts. Optional filter: /api/alerts/?host=<id>"""
    serializer_class = AlertSerializer

    def get_queryset(self):
        qs = Alert.objects.select_related('host')
        host_id = self.request.query_params.get('host')
        if host_id and host_id.isdigit():
            qs = qs.filter(host_id=int(host_id))
        return qs[:50]


@api_view(['GET'])
def summary(request):
    return Response(get_summary())


@api_view(['GET'])
def host_stats(request, pk):
    try:
        host = Host.objects.get(pk=pk)
    except Host.DoesNotExist:
        return Response({'error': 'Host not found'}, status=status.HTTP_404_NOT_FOUND)
    return Response(get_host_stats(host))


@api_view(['POST'])
def check_now(request, pk):
    try:
        host = Host.objects.get(pk=pk)
    except Host.DoesNotExist:
        return Response({'error': 'Host not found'}, status=status.HTTP_404_NOT_FOUND)

    is_up, response_time, status_code = run_check(host)
    log = record_check_and_alert(host, is_up, response_time, status_code)

    return Response({
        'host': host.name,
        'check_type': host.check_type,
        'is_up': is_up,
        'response_time_ms': response_time,
        'status_code': status_code,
        'checked_at': log.checked_at,
    }, status=status.HTTP_200_OK)


@api_view(['POST'])
def check_all(request):
    results = []
    for host in Host.objects.filter(is_active=True):
        is_up, response_time, status_code = run_check(host)
        record_check_and_alert(host, is_up, response_time, status_code)
        results.append({
            'host': host.name,
            'check_type': host.check_type,
            'is_up': is_up,
            'response_time_ms': response_time,
            'status_code': status_code,
        })
    return Response(results, status=status.HTTP_200_OK)