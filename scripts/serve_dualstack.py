#!/usr/bin/env python3
"""Dual-stack (IPv6 ::1 + IPv4 0.0.0.0) threaded HTTP/1.1 static server for Ark Nova.

Eliminates ngrok `dial tcp [::1]:8765: connect: connection refused` 502 errors and
socket backlog resets under high concurrent card-art bursts.
"""

import functools
import http.server
import os
import socket
import sys


class DualStackThreadingHTTPServer(http.server.ThreadingHTTPServer):
    address_family = socket.AF_INET6
    request_queue_size = 256
    daemon_threads = True

    def server_bind(self):
        self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        try:
            self.socket.setsockopt(socket.IPPROTO_IPV6, socket.IPV6_V6ONLY, 0)
        except OSError:
            pass
        super().server_bind()


class QuietHTTP11Handler(http.server.SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
    root_dir = (
        sys.argv[2]
        if len(sys.argv) > 2
        else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    )
    handler = functools.partial(QuietHTTP11Handler, directory=root_dir)
    with DualStackThreadingHTTPServer(("::", port), handler) as httpd:
        print(f"Serving {root_dir} on dual-stack [::]:{port} (IPv4 + IPv6 HTTP/1.1)", flush=True)
        httpd.serve_forever()


if __name__ == "__main__":
    main()
