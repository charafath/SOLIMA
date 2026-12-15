<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{{ $subjectLine }}</title>
</head>
<body style="margin:0;padding:0;background:#eef1f6;font-family:Arial,Helvetica,sans-serif;color:#1f2937;">
<span style="display:none;max-height:0;overflow:hidden;">{{ $preheader }}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef1f6;padding:24px 12px;">
<tr><td align="center">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden;">
    <tr><td style="background:#0b1730;padding:22px 28px;">
      <span style="font-size:22px;font-weight:800;letter-spacing:1px;color:#ffffff;">SOLIMA</span>
      <span style="display:block;font-size:12px;color:#fca5a5;margin-top:2px;">Solidarité Médicale pour l’Afrique</span>
    </td></tr>
    <tr><td style="height:4px;background:#c81e1e;line-height:4px;font-size:0;">&nbsp;</td></tr>
    @if ($imageUrl)
    <tr><td><img src="{{ $imageUrl }}" alt="" width="600" style="display:block;width:100%;max-width:600px;height:auto;border:0;"></td></tr>
    @endif
    <tr><td style="padding:30px 28px 8px;">
      <h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;color:#0b1730;">{{ $heading }}</h1>
      @foreach ($lines as $line)
      <p style="margin:0 0 14px;font-size:15px;line-height:1.6;">{{ $line }}</p>
      @endforeach
      @if ($actionUrl)
      <p style="margin:24px 0 8px;"><a href="{{ $actionUrl }}" style="display:inline-block;background:#c81e1e;color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;padding:13px 24px;border-radius:10px;">{{ $actionLabel }}</a></p>
      <p style="margin:8px 0 0;font-size:12px;color:#6b7280;word-break:break-all;">Si le bouton ne fonctionne pas : {{ $actionUrl }}</p>
      @endif
    </td></tr>
    <tr><td style="padding:22px 28px 26px;border-top:1px solid #e5e7eb;font-size:12px;line-height:1.6;color:#6b7280;">
      @if ($footerNote)<p style="margin:0 0 8px;">{{ $footerNote }}</p>@endif
      @if ($unsubscribeUrl)<p style="margin:0 0 8px;">Vous recevez cet e-mail car vous êtes abonné(e) aux actualités de SOLIMA. <a href="{{ $unsubscribeUrl }}" style="color:#c81e1e;">Se désinscrire</a></p>@endif
      <p style="margin:0;">SOLIMA — Solidarité Médicale pour l’Afrique · France &amp; Bénin</p>
    </td></tr>
  </table>
</td></tr>
</table>
</body>
</html>
