"""Helper, not on class diagram · sends email through an SMTP service (Resend), with the settings deploy/setup-email.sh puts on the Pi."""

from __future__ import annotations

import os
import smtplib
import ssl
import threading
from email.message import EmailMessage

from flask import current_app

SETTINGS = ("SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASSWORD", "MAIL_FROM")


def mail_settings():
    """The settings from the environment, or None when any is missing: then no email can be sent."""
    settings = {name: os.environ.get(name, "") for name in SETTINGS}
    return settings if all(settings.values()) else None


def send_email(to, subject, text):
    """Sends in the background: the visitor doesn't wait, and can't tell from the time taken whether anything was sent."""
    settings, logger = current_app.config["MAIL"], current_app.logger

    def send():
        try:
            deliver(settings, to, subject, text)
        except Exception as error:  # nobody is waiting for the answer, so the log is the only place to say it
            logger.error("An email could not be sent: %s", type(error).__name__)

    threading.Thread(target=send, daemon=True).start()


def deliver(settings, to, subject, text):
    message = EmailMessage()
    message["From"], message["To"], message["Subject"] = settings["MAIL_FROM"], to, subject
    message.set_content(text)
    with smtplib.SMTP_SSL(
        settings["SMTP_HOST"], int(settings["SMTP_PORT"]), context=ssl.create_default_context(), timeout=20
    ) as server:
        server.login(settings["SMTP_USER"], settings["SMTP_PASSWORD"])
        server.send_message(message)
