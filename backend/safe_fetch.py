"""Helper, not on class diagram · fetches a web page someone gave the link of. The server sits on a home network, so it only ever connects to public addresses."""

from __future__ import annotations

import http.client
import ipaddress
import socket
import ssl
import time
import urllib.error
import urllib.request
import zlib
from urllib.parse import quote, urlsplit

USER_AGENT = "Mozilla/5.0 (compatible; RecipeReader/1.0)"
PORTS = {"http": 80, "https": 443}
MAX_BYTES = 4_000_000
WAIT = 10  # seconds for each answer from the website
MAX_SECONDS = 25  # for the whole page


class FetchProblem(Exception):
    """The page couldn't be fetched."""


def fetch_page(url):
    """The page's HTML as text. Raises FetchProblem."""
    deadline = time.monotonic() + MAX_SECONDS
    headers = {"User-Agent": USER_AGENT, "Accept": "text/html,application/xhtml+xml", "Accept-Encoding": "gzip", "Accept-Language": "en-GB,en;q=0.8"}
    try:
        request = urllib.request.Request(_plain(url), headers=headers)
        with _opener().open(request, timeout=WAIT) as response:
            if response.headers.get_content_type() not in ("text/html", "application/xhtml+xml"):
                raise FetchProblem("not a web page")
            return _text(response, deadline)
    except FetchProblem:
        raise
    except (OSError, http.client.HTTPException, ValueError, zlib.error) as error:  # OSError covers urllib's, ssl's and the time running out
        raise FetchProblem(type(error).__name__) from error


def public_address(host, port):
    """An address of the host to connect to. Refuses when any of its addresses is on a private network, or is this computer."""
    addresses = {found[4][0] for found in socket.getaddrinfo(host, port, socket.AF_INET, socket.SOCK_STREAM)}
    if not addresses or not all(ipaddress.ip_address(address).is_global for address in addresses):
        raise FetchProblem("not a public address")
    return sorted(addresses)[0]


def _connect(host, port, timeout):
    # Connects to the very address that was checked: looking the name up again could give another one
    return socket.create_connection((public_address(host, port), port), timeout)


class _Connection(http.client.HTTPConnection):
    def connect(self):
        self.sock = _connect(self.host, self.port, self.timeout)


class _SecureConnection(http.client.HTTPSConnection):
    def connect(self):
        self.sock = ssl.create_default_context().wrap_socket(_connect(self.host, self.port, self.timeout), server_hostname=self.host)


class _Handler(urllib.request.HTTPHandler, urllib.request.HTTPSHandler):
    def http_open(self, request):
        return self.do_open(_Connection, _checked(request))

    def https_open(self, request):
        return self.do_open(_SecureConnection, _checked(request))


class _Redirects(urllib.request.HTTPRedirectHandler):
    max_redirections = 5

    def redirect_request(self, request, response, code, message, headers, new_url):
        return super().redirect_request(request, response, code, message, headers, _plain(new_url))


def _opener():
    """Without urllib's usual handlers for files, FTP and proxies. Every redirect comes through _Handler again."""
    opener = urllib.request.OpenerDirector()
    for handler in (_Handler(), _Redirects(), urllib.request.HTTPDefaultErrorHandler(), urllib.request.HTTPErrorProcessor()):
        opener.add_handler(handler)
    return opener


def _checked(request):
    parts = urlsplit(request.full_url)
    if parts.username or parts.password or (parts.port or PORTS[parts.scheme]) != PORTS[parts.scheme]:
        raise FetchProblem("not a plain web address")
    return request


def _plain(url):
    """The link with spaces and accents written the way HTTP needs. Raises FetchProblem when it isn't http or https."""
    parts = urlsplit(url)
    if parts.scheme not in PORTS or not parts.hostname:
        raise FetchProblem("not a web link")
    try:
        parts.netloc.encode("ascii")
    except UnicodeEncodeError:
        parts = parts._replace(netloc=parts.netloc.encode("idna").decode("ascii"))
    safe = "/:;,@!$&'()*+=~%-._?"
    return parts._replace(path=quote(parts.path, safe=safe), query=quote(parts.query, safe=safe), fragment="").geturl()


def _text(response, deadline):
    unzip = zlib.decompressobj(wbits=47) if response.headers.get("Content-Encoding", "").lower() == "gzip" else None
    page = bytearray()
    while len(page) < MAX_BYTES:
        if time.monotonic() > deadline:
            raise FetchProblem("too slow")
        piece = response.read1(65536)
        if not piece:
            break
        page += unzip.decompress(piece, MAX_BYTES) if unzip else piece
    charset = response.headers.get_content_charset() or "utf-8"
    try:
        return page[:MAX_BYTES].decode(charset, errors="replace")
    except LookupError:  # a character set Python doesn't know
        return page[:MAX_BYTES].decode("utf-8", errors="replace")
