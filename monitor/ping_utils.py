from ping3 import ping

def check_host(ip_address, timeout=2):
    try:
        result = ping(ip_address, timeout=timeout)
        if result is None or result is False:
            return False, None
        return True, round(result * 1000, 2)
    except Exception:
        return False, None