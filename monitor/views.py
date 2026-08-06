from rest_framework import generics, status
from rest_framework.decorators import api_view
from rest_framework.response import Response
from .models import Host, PingLog
from .serializers import HostSerializer, HostDetailSerializer
from .ping_utils import check_host


class HostListCreateView(generics.ListCreateAPIView):
    queryset = Host.objects.all()
    serializer_class = HostSerializer


class HostDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Host.objects.all()
    serializer_class = HostDetailSerializer


@api_view(['POST'])
def check_now(request, pk):
    try:
        host = Host.objects.get(pk=pk)
    except Host.DoesNotExist:
        return Response({'error': 'Host not found'}, status=status.HTTP_404_NOT_FOUND)

    is_up, response_time = check_host(host.ip_address)
    log = PingLog.objects.create(
        host=host,
        is_up=is_up,
        response_time_ms=response_time
    )

    return Response({
        'host': host.name,
        'ip_address': host.ip_address,
        'is_up': is_up,
        'response_time_ms': response_time,
        'checked_at': log.checked_at
    }, status=status.HTTP_200_OK)


@api_view(['POST'])
def check_all(request):
    results = []
    for host in Host.objects.all():
        is_up, response_time = check_host(host.ip_address)
        PingLog.objects.create(host=host, is_up=is_up, response_time_ms=response_time)
        results.append({
            'host': host.name,
            'ip_address': host.ip_address,
            'is_up': is_up,
            'response_time_ms': response_time
        })
    return Response(results, status=status.HTTP_200_OK)
