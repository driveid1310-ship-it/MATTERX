"""Configurable SMTP email delivery for MATTERX verification and password reset flows."""

import smtplib
from dataclasses import dataclass
from email.message import EmailMessage
from typing import Protocol

from app.core.config import get_settings
from app.core.logging import logger


@dataclass
class EmailDeliveryResult:
    sent: bool
    reason: str


class EmailSenderProtocol(Protocol):
    def send(
        self,
        *,
        to_email: str,
        subject: str,
        text_body: str,
        html_body: str | None = None,
    ) -> EmailDeliveryResult: ...


_custom_sender: EmailSenderProtocol | None = None


def set_email_sender_for_tests(sender: EmailSenderProtocol | None) -> None:
    """Allow isolated unit/integration tests to inject a mock email transport."""
    global _custom_sender
    _custom_sender = sender


def send_auth_email(
    *,
    to_email: str,
    subject: str,
    text_body: str,
    html_body: str | None = None,
) -> EmailDeliveryResult:
    """Send authentication workflow email via SMTP when configured; fail safely otherwise."""
    if _custom_sender is not None:
        return _custom_sender.send(
            to_email=to_email,
            subject=subject,
            text_body=text_body,
            html_body=html_body,
        )

    settings = get_settings()
    if not settings.is_smtp_configured:
        logger.info("SMTP not configured; skipping email dispatch for '%s'.", subject)
        return EmailDeliveryResult(sent=False, reason="smtp_not_configured")

    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = settings.smtp_from
    msg["To"] = to_email
    msg.set_content(text_body)
    if html_body:
        msg.add_alternative(html_body, subtype="html")

    try:
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10) as client:
            if settings.smtp_use_tls:
                client.starttls()
            if settings.smtp_user and settings.smtp_password:
                client.login(settings.smtp_user, settings.smtp_password)
            client.send_message(msg)
        return EmailDeliveryResult(sent=True, reason="sent")
    except Exception as exc:
        logger.warning("SMTP dispatch failed safely: %s", type(exc).__name__)
        return EmailDeliveryResult(sent=False, reason="smtp_delivery_error")
