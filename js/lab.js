// Simulated lab for Python missions: fake socket/requests modules and log files. Runs inside Pyodide.
const LAB_PY = String.raw`import sys, types

AUTH = """Dec 8 03:11:58 lab sshd[905]: Accepted password for analyst from 192.0.2.15 port 50110 ssh2
Dec 8 03:12:01 lab sshd[911]: Failed password for root from 203.0.113.42 port 51122 ssh2
Dec 8 03:12:03 lab sshd[911]: Failed password for root from 203.0.113.42 port 51124 ssh2
Dec 8 03:12:06 lab sshd[911]: Failed password for invalid user admin from 203.0.113.42 port 51130 ssh2
"""
ACCESS = """198.51.100.7 - - [08/Dec/2026:10:01:12 +0000] "GET / HTTP/1.1" 200 512
203.0.113.42 - - [08/Dec/2026:10:01:15 +0000] "GET /admin HTTP/1.1" 403 199
203.0.113.42 - - [08/Dec/2026:10:01:16 +0000] "GET /wp-login.php HTTP/1.1" 404 199
192.0.2.15 - - [08/Dec/2026:10:02:01 +0000] "GET /index.html HTTP/1.1" 200 512
198.51.100.7 - - [08/Dec/2026:10:02:09 +0000] "GET /about HTTP/1.1" 200 734
203.0.113.42 - - [08/Dec/2026:10:03:30 +0000] "GET /.env HTTP/1.1" 404 199
"""
ALERTS = '[{"name": "SSH brute force", "severity": "high"}, {"name": "Port scan", "severity": "low"}, {"name": "Malware beacon", "severity": "high"}, {"name": "Old TLS version", "severity": "medium"}]'
SAMPLE = b"MZ\x90\x00 totally-not-malware payload v2\n"
# Operator-track fixtures
JWT = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyIjoiYW5hbHlzdCIsInJvbGUiOiJhZG1pbiIsImlhdCI6MTcwMDAwMDAwMH0.T49QliCfVDj6NQJ4bUpYDrOikTnWCc0EjK5RGJqOaSQ"
HMAC_KEY = b"api-signing-key"
HMAC_MSG = b"amount=100&to=ops"
HMAC_MAC = "f093efabc5b6de9e034d9a6a56e4fe833bd68709a441f7c033dcc6e6a3226826"
RECORD = b"NIDS\x02\x01\x00\x00\x059"   # struct >4sBBI : magic, version, flags, seq=1337
API_TOKEN = "s3cr3t-ops-2089"
LAB = "10.0.0.5"
OPEN_PORTS = {22: b"SSH-2.0-OpenSSH_7.6p1 Ubuntu-4ubuntu0.3\r\n", 80: b"", 445: b""}

class _Sock:
    def __init__(self, *a, **k): self.port = None
    def settimeout(self, t): pass
    def connect_ex(self, addr):
        host, port = addr
        if host == LAB and port in OPEN_PORTS:
            self.port = port
            return 0
        return 111  # ECONNREFUSED
    def connect(self, addr):
        if self.connect_ex(addr): raise ConnectionRefusedError(111, "Connection refused")
    def recv(self, n=1024): return OPEN_PORTS.get(self.port, b"")[:n]
    def send(self, data): return len(data)
    sendall = send
    def close(self): pass
    def __enter__(self): return self
    def __exit__(self, *a): self.close()

_socket = types.ModuleType("socket")
_socket.socket, _socket.AF_INET, _socket.SOCK_STREAM = _Sock, 2, 1
_socket.timeout, _socket.error = TimeoutError, OSError
_socket.setdefaulttimeout = lambda t: None

class _Resp:
    def __init__(self, url, status=200, text="<h1>It works!</h1>", extra=None):
        self.url, self.status_code, self.ok = url, status, status < 400
        self.headers = {"Server": "Apache/2.4.29 (Ubuntu)", "Content-Type": "text/html"}
        if extra: self.headers.update(extra)
        self.text = text
    def json(self):
        import json as _j
        return _j.loads(self.text)

def _get(url, **kw):
    if url.split("/")[2].split(":")[0] != LAB:
        raise ConnectionError("Lab network only: try http://10.0.0.5")
    path = "/" + url.split("/", 3)[3] if url.count("/") > 2 else "/"
    # a token-protected admin API endpoint, for the request-forging mission
    if path.startswith("/api/admin"):
        auth = (kw.get("headers") or {}).get("Authorization", "")
        if auth == "Bearer " + API_TOKEN:
            return _Resp(url, 200, '{"role": "admin", "secret": "FLAG{bearer_token_accepted}"}',
                         {"Content-Type": "application/json"})
        return _Resp(url, 401, '{"error": "unauthorized"}', {"Content-Type": "application/json"})
    return _Resp(url)

_requests = types.ModuleType("requests")
_requests.get, _requests.ConnectionError = _get, ConnectionError

def _run(src):
    import io, contextlib, traceback
    sys.modules["socket"], sys.modules["requests"] = _socket, _requests
    with open("auth.log", "w") as f: f.write(AUTH)
    with open("access.log", "w") as f: f.write(ACCESS)
    with open("alerts.json", "w") as f: f.write(ALERTS)
    with open("sample.bin", "wb") as f: f.write(SAMPLE)
    with open("token.jwt", "w") as f: f.write(JWT)
    with open("record.bin", "wb") as f: f.write(RECORD)
    buf = io.StringIO()
    try:
        with contextlib.redirect_stdout(buf):
            exec(compile(src, "<mission>", "exec"), {"__name__": "__main__"})
        return [buf.getvalue(), ""]
    except BaseException as e:
        tb = [f.lineno for f in traceback.extract_tb(e.__traceback__) if f.filename == "<mission>"]
        where = f"line {tb[-1]}: " if tb else ""
        return [buf.getvalue(), where + "".join(traceback.format_exception_only(type(e), e)).strip()]
`;
