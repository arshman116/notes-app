<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <title>A note has been shared with you</title>
</head>
<body style="margin:0;background:#f8f8f5;font-family:Inter,Arial,sans-serif;color:#292c28;">
<div style="max-width:560px;margin:0 auto;padding:32px 24px;">
    <p style="font-size:12px;letter-spacing:.12em;color:#7a8077;font-weight:700;margin:0 0 20px;">NOTED · PRIVATE SHARING</p>
    <h1 style="font-size:24px;margin:0 0 12px;">A note has been shared with you</h1>
    <p style="font-size:15px;line-height:1.6;margin:0 0 16px;">
        Hello {{ $recipient }}, a note titled <strong>{{ $title }}</strong> has been shared with you as read-only.
    </p>
    <p style="margin:0 0 24px;">
        <a href="{{ $url }}" style="display:inline-block;background:#2f5d42;color:#ffffff;text-decoration:none;border-radius:8px;padding:11px 18px;font-size:14px;font-weight:600;">Read the note</a>
    </p>
    <p style="font-size:13px;color:#777d74;line-height:1.6;margin:0;">
        This link expires {{ $expiresAt->toDayDateTimeString() }} and cannot be used after the owner revokes it.
        If the link button does not work, copy this address into your browser:<br>
        <span style="word-break:break-all;">{{ $url }}</span>
    </p>
</div>
</body>
</html>
