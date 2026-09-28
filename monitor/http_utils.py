import time
import requests


def check_http(url, timeout=5):
    """
    Returns (is_up: bool, response_time_ms: float or None, status_code: int or None)
    """
    try:
        start = time.time()
        response = requests.get(url, timeout=timeout)
        elapsed_ms = round((time.time() - start) * 1000, 2)

        is_up = response.status_code < 400  # 2xx/3xx = up, 4xx/5xx = service error
        return is_up, elapsed_ms, response.status_code

    except requests.exceptions.RequestException:
        return False, None, None
        