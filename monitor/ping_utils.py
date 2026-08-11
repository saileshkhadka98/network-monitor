from ping3 import ping
from .http_utils import check_http

def check_host(ip_address, timeout=2):
    try:
        result = ping(ip_address, timeout=timeout)
        if result is None or result is False:
            return False, None
        return True, round(result * 1000, 2)
    except Exception:
        return False, None




def run_check(host):
    """
    Dispatches to the correct check type based on the host's configuration.
    Returns (is_up, response_time_ms, status_code)
    """
    if host.check_type == 'HTTP':
        if not host.url:
            return False, None, None
        return check_http(host.url)
    else:
        is_up, response_time = check_host(host.ip_address)
        return is_up, response_time, None  # status_code is None for ping checks    