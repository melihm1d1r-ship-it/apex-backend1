/**
 * Apex Cleaner - Lisans Anahtari Sunucusu
 * ----------------------------------------
 * Bagimliliksiz (sadece Node.js yerlesik modulleri ile calisir, "npm install" GEREKMEZ).
 * Calistirmak icin:  node server.js
 *
 * Ne yapar:
 *  - Sabit lisans anahtarlari uretir (ornek: APEX-3F9K-7QX2-9ZLM)
 *  - Her anahtar, ilk aktivasyonda bir PC'nin donanim kimligine (HWID) kilitlenir
 *  - Sen (admin), /admin panelinden istedigin anahtarin HWID kilidini sifirlayabilir
 *    ya da elle belirli bir HWID atayabilirsin
 *  - PC Temizleyici (Apex Cleaner) programi bu sunucuya baglanip anahtari dogrular
 *
 * ONEMLI: APEX_SECRET degerini degistirirsen, ayni degeri Apex-Cleaner-GUI.ps1
 * icindeki $script:LicSecret degiskeninde de degistirmen gerekir. Aksi halde
 * uretilen tokenlar program tarafindan dogrulanamaz.
 */

'use strict';

const http = require('http');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

// ---------- Gömülü arayüz dosyaları (tek dosya, klasör karmaşası olmasın diye base64 ile içeri alındı) ----------
const INDEX_HTML_B64 = [
'PCFkb2N0eXBlIGh0bWw+CjxodG1sIGxhbmc9InRyIj4KPGhlYWQ+CjxtZXRhIGNoYXJzZXQ9InV0Zi04Ij4KPG1ldGEgbmFtZT0i',
'dmlld3BvcnQiIGNvbnRlbnQ9IndpZHRoPWRldmljZS13aWR0aCwgaW5pdGlhbC1zY2FsZT0xIj4KPHRpdGxlPkFwZXggQ2xlYW5l',
'cjwvdGl0bGU+CjxsaW5rIHJlbD0iaWNvbiIgaHJlZj0iZGF0YTosIj4KPGxpbmsgcmVsPSJwcmVjb25uZWN0IiBocmVmPSJodHRw',
'czovL2ZvbnRzLmdvb2dsZWFwaXMuY29tIj4KPGxpbmsgcmVsPSJwcmVjb25uZWN0IiBocmVmPSJodHRwczovL2ZvbnRzLmdzdGF0',
'aWMuY29tIiBjcm9zc29yaWdpbj4KPGxpbmsgaHJlZj0iaHR0cHM6Ly9mb250cy5nb29nbGVhcGlzLmNvbS9jc3MyP2ZhbWlseT1T',
'cGFjZStHcm90ZXNrOndnaHRANTAwOzYwMDs3MDAmZmFtaWx5PUludGVyOndnaHRANDAwOzUwMDs2MDAmZGlzcGxheT1zd2FwIiBy',
'ZWw9InN0eWxlc2hlZXQiPgo8c3R5bGU+CiAgOnJvb3R7CiAgICAtLWJnLTA6IzA1MDkxMzsgLS1iZy0xOiMwQjE0MzA7IC0tdmVp',
'bi0yOiMxRTYzRDY7IC0tdmVpbi0zOiMwMEM4RkY7CiAgICAtLXRleHQtMDojRURGM0ZGOyAtLXRleHQtMTojQUVDMEVDOyAtLXRl',
'eHQtMjojNkU4MEFDOyAtLWJvcmRlcjojMjQzNDVFOwogIH0KICAqe2JveC1zaXppbmc6Ym9yZGVyLWJveDt9CiAgYm9keXsKICAg',
'IG1hcmdpbjowOyBtaW4taGVpZ2h0OjEwMHZoOyBiYWNrZ3JvdW5kOnZhcigtLWJnLTApOyBjb2xvcjp2YXIoLS10ZXh0LTApOwog',
'ICAgZm9udC1mYW1pbHk6J0ludGVyJyxzeXN0ZW0tdWksc2Fucy1zZXJpZjsgcG9zaXRpb246cmVsYXRpdmU7IG92ZXJmbG93LXg6',
'aGlkZGVuOwogIH0KICAudmVpbnN7CiAgICBwb3NpdGlvbjpmaXhlZDsgaW5zZXQ6MDsgei1pbmRleDowOyBvdmVyZmxvdzpoaWRk',
'ZW47IHBvaW50ZXItZXZlbnRzOm5vbmU7CiAgICBiYWNrZ3JvdW5kOgogICAgICByYWRpYWwtZ3JhZGllbnQoMTEwMHB4IDcwMHB4',
'IGF0IDEyJSAtMTAlLCAjMEUyMDUwIDAlLCB0cmFuc3BhcmVudCA2MCUpLAogICAgICByYWRpYWwtZ3JhZGllbnQoOTAwcHggNjAw',
'cHggYXQgMTEwJSAxMCUsICMwQTE3MzMgMCUsIHRyYW5zcGFyZW50IDU1JSksCiAgICAgIGxpbmVhci1ncmFkaWVudCgxNjBkZWcs',
'IHZhcigtLWJnLTApIDAlLCB2YXIoLS1iZy0xKSA0OCUsIHZhcigtLWJnLTApIDEwMCUpOwogIH0KICAudmVpbi1ibG9ieyBwb3Np',
'dGlvbjphYnNvbHV0ZTsgYm9yZGVyLXJhZGl1czo1MCU7IGZpbHRlcjpibHVyKDcwcHgpOyBvcGFjaXR5Oi41OwogICAgYmFja2dy',
'b3VuZDpyYWRpYWwtZ3JhZGllbnQoY2lyY2xlIGF0IDMwJSAzMCUsIHZhcigtLXZlaW4tMyksIHZhcigtLXZlaW4tMikgNDUlLCB0',
'cmFuc3BhcmVudCA3MiUpOwogICAgYW5pbWF0aW9uOmRyaWZ0IDI0cyBlYXNlLWluLW91dCBpbmZpbml0ZTsgfQogIC52ZWluLWJs',
'b2IuYjF7IHdpZHRoOjY4MHB4OyBoZWlnaHQ6NjgwcHg7IHRvcDotMjIwcHg7IGxlZnQ6LTE2MHB4OyB9CiAgLnZlaW4tYmxvYi5i',
'Mnsgd2lkdGg6NTIwcHg7IGhlaWdodDo1MjBweDsgYm90dG9tOi0yMDBweDsgcmlnaHQ6LTEyMHB4OyBhbmltYXRpb24tZHVyYXRp',
'b246MTlzOyBhbmltYXRpb24tZGVsYXk6LTdzOyBvcGFjaXR5Oi4zODsgfQogIEBrZXlmcmFtZXMgZHJpZnR7IDAlLDEwMCV7IHRy',
'YW5zZm9ybTp0cmFuc2xhdGUoMCwwKSBzY2FsZSgxKTt9IDUwJXsgdHJhbnNmb3JtOnRyYW5zbGF0ZSg1JSwtNyUpIHNjYWxlKDEu',
'MSk7fSB9CiAgQG1lZGlhIChwcmVmZXJzLXJlZHVjZWQtbW90aW9uOiByZWR1Y2UpeyAudmVpbi1ibG9ieyBhbmltYXRpb246bm9u',
'ZTsgfSB9CgogIC53cmFweyBwb3NpdGlvbjpyZWxhdGl2ZTsgei1pbmRleDoxOyBtYXgtd2lkdGg6NzYwcHg7IG1hcmdpbjowIGF1',
'dG87IHBhZGRpbmc6MTR2aCAyNHB4IDEwdmg7IH0KICAuYnJhbmR7IGRpc3BsYXk6ZmxleDsgYWxpZ24taXRlbXM6Y2VudGVyOyBn',
'YXA6MTJweDsgbWFyZ2luLWJvdHRvbTo1NnB4OyB9CiAgLmJyYW5kLW1hcmt7IHdpZHRoOjM0cHg7IGhlaWdodDozNHB4OyBib3Jk',
'ZXItcmFkaXVzOjEwcHg7IGJhY2tncm91bmQ6bGluZWFyLWdyYWRpZW50KDEzNWRlZywgdmFyKC0tdmVpbi0zKSwgdmFyKC0tdmVp',
'bi0yKSk7CiAgICBkaXNwbGF5OmZsZXg7IGFsaWduLWl0ZW1zOmNlbnRlcjsganVzdGlmeS1jb250ZW50OmNlbnRlcjsgYm94LXNo',
'YWRvdzowIDAgMCAxcHggI2ZmZmZmZjIyIGluc2V0OyB9CiAgLmJyYW5kLW1hcmsgc3ZneyB3aWR0aDoxOHB4OyBoZWlnaHQ6MThw',
'eDsgfQogIC5icmFuZC1uYW1leyBmb250LWZhbWlseTonU3BhY2UgR3JvdGVzaycsc2Fucy1zZXJpZjsgZm9udC13ZWlnaHQ6NzAw',
'OyBmb250LXNpemU6MS4xcmVtOyB9CgogIGgxeyBmb250LWZhbWlseTonU3BhY2UgR3JvdGVzaycsc2Fucy1zZXJpZjsgZm9udC1z',
'aXplOmNsYW1wKDIuMXJlbSw1dncsMy4xcmVtKTsgbGluZS1oZWlnaHQ6MS4wODsgbWFyZ2luOjAgMCAxOHB4OyBmb250LXdlaWdo',
'dDo2MDA7IH0KICAubGVkZXsgY29sb3I6dmFyKC0tdGV4dC0xKTsgZm9udC1zaXplOjEuMDhyZW07IGxpbmUtaGVpZ2h0OjEuNjsg',
'bWF4LXdpZHRoOjUwY2g7IG1hcmdpbjowIDAgNDRweDsgfQoKICAuZmVhdHVyZXN7IGRpc3BsYXk6Z3JpZDsgZ3JpZC10ZW1wbGF0',
'ZS1jb2x1bW5zOnJlcGVhdChhdXRvLWZpdCxtaW5tYXgoMjEwcHgsMWZyKSk7IGdhcDoxcHg7IGJhY2tncm91bmQ6dmFyKC0tYm9y',
'ZGVyKTsKICAgIGJvcmRlcjoxcHggc29saWQgdmFyKC0tYm9yZGVyKTsgYm9yZGVyLXJhZGl1czoxNHB4OyBvdmVyZmxvdzpoaWRk',
'ZW47IG1hcmdpbi1ib3R0b206NDhweDsgfQogIC5mZWF0dXJleyBiYWNrZ3JvdW5kOiMwQjE0MzA7IHBhZGRpbmc6MjJweCAyMHB4',
'OyB9CiAgLmZlYXR1cmUgaDN7IGZvbnQtc2l6ZTouOTVyZW07IG1hcmdpbjowIDAgNnB4OyBmb250LXdlaWdodDo2MDA7IH0KICAu',
'ZmVhdHVyZSBweyBmb250LXNpemU6LjgycmVtOyBjb2xvcjp2YXIoLS10ZXh0LTIpOyBtYXJnaW46MDsgbGluZS1oZWlnaHQ6MS41',
'OyB9CgogIC5hY3RpdmF0ZXsgYm9yZGVyOjFweCBzb2xpZCB2YXIoLS1ib3JkZXIpOyBib3JkZXItcmFkaXVzOjE0cHg7IHBhZGRp',
'bmc6MjZweCAyOHB4OyBiYWNrZ3JvdW5kOiMwRTFBM0E3NzsgfQogIC5hY3RpdmF0ZSBoMnsgZm9udC1mYW1pbHk6J1NwYWNlIEdy',
'b3Rlc2snLHNhbnMtc2VyaWY7IGZvbnQtc2l6ZToxLjFyZW07IG1hcmdpbjowIDAgMTBweDsgfQogIC5hY3RpdmF0ZSBweyBjb2xv',
'cjp2YXIoLS10ZXh0LTEpOyBmb250LXNpemU6LjlyZW07IGxpbmUtaGVpZ2h0OjEuNjsgbWFyZ2luOjA7IH0KICAuYWN0aXZhdGUg',
'Y29kZXsgYmFja2dyb3VuZDojMEExMzMwOyBib3JkZXI6MXB4IHNvbGlkIHZhcigtLWJvcmRlcik7IHBhZGRpbmc6MnB4IDdweDsg',
'Ym9yZGVyLXJhZGl1czo2cHg7IGZvbnQtc2l6ZTouODRyZW07IH0KCiAgZm9vdGVyeyBtYXJnaW4tdG9wOjcwcHg7IGNvbG9yOnZh',
'cigtLXRleHQtMik7IGZvbnQtc2l6ZTouNzhyZW07IH0KPC9zdHlsZT4KPC9oZWFkPgo8Ym9keT4KICA8ZGl2IGNsYXNzPSJ2ZWlu',
'cyI+PGRpdiBjbGFzcz0idmVpbi1ibG9iIGIxIj48L2Rpdj48ZGl2IGNsYXNzPSJ2ZWluLWJsb2IgYjIiPjwvZGl2PjwvZGl2Pgog',
'IDxkaXYgY2xhc3M9IndyYXAiPgogICAgPGRpdiBjbGFzcz0iYnJhbmQiPgogICAgICA8ZGl2IGNsYXNzPSJicmFuZC1tYXJrIj48',
'c3ZnIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSI+PHBhdGggZD0iTTEyLDIgTDE0LDEwIEwyMiwxMiBMMTQsMTQgTDEy',
'LDIyIEwxMCwxNCBMMiwxMiBMMTAsMTAgWiIgZmlsbD0id2hpdGUiLz48L3N2Zz48L2Rpdj4KICAgICAgPGRpdiBjbGFzcz0iYnJh',
'bmQtbmFtZSI+QXBleCBDbGVhbmVyPC9kaXY+CiAgICA8L2Rpdj4KCiAgICA8aDE+UEMnbmkgZ2VyZWtzaXogecO8a3RlbiBrdXJ0',
'YXIsIHRlayBwZW5jZXJlZGVuLjwvaDE+CiAgICA8cCBjbGFzcz0ibGVkZSI+UkFNIHZlIFZSQU0gw7ZuYmVsbGXEn2luaSBib8Wf',
'YWx0xLFyLCBib3p1ayBrYXnEsXQgZGVmdGVyaSBnaXJkaWxlcmluaSBidWx1ciwgdGFyYXnEsWPEsSDDtm5iZWxsZcSfaW5pIHRl',
'bWl6bGVyIHZlIMWfw7xwaGVsaSBkb3N5YWxhcsSxIMO2bmNlIGthcmFudGluYXlhIGFsxLFyIOKAlCBoacOnYmlyIMWfZXlpIHNv',
'cm1hbiBkxLHFn8SxbmRhIGthbMSxY8SxIHNpbG1lei48L3A+CgogICAgPGRpdiBjbGFzcz0iZmVhdHVyZXMiPgogICAgICA8ZGl2',
'IGNsYXNzPSJmZWF0dXJlIj48aDM+SMSxemzEsSAmYW1wOyBEZXJpbiBUZW1pemxpazwvaDM+PHA+VGVrIHTEsWtsYSDDtm5iZWxs',
'ZWssIGdlw6dpY2kgZG9zeWEgdmUgZXNraSBrdXJ1bHVtIGFydMSxa2xhcsSxbsSxIHRlbWl6bGVyLjwvcD48L2Rpdj4KICAgICAg',
'PGRpdiBjbGFzcz0iZmVhdHVyZSI+PGgzPkthcmFudGluYSBpbGtlc2k8L2gzPjxwPsWew7xwaGVsaSBidWx1bmFuIGhpw6diaXIg',
'xZ9leSBvdG9tYXRpayBzaWxpbm1leiwgw7ZuY2Uga2FyYW50aW5heWEgYWzEsW7EsXIuPC9wPjwvZGl2PgogICAgICA8ZGl2IGNs',
'YXNzPSJmZWF0dXJlIj48aDM+S2F5xLF0IERlZnRlcmkgJmFtcDsgQmHFn2xhbmfEscOnPC9oMz48cD5LxLFyxLFrIGthecSxdGxh',
'csSxIHZlIGdlcmVrc2l6IGJhxZ9sYW5nxLHDpyDDtsSfZWxlcmluaSBidWx1ci48L3A+PC9kaXY+CiAgICA8L2Rpdj4KCiAgICA8',
'ZGl2IGNsYXNzPSJhY3RpdmF0ZSI+CiAgICAgIDxoMj5MaXNhbnPEsW4gbcSxIHZhcj88L2gyPgogICAgICA8cD5BcGV4IENsZWFu',
'ZXInxLEgaWxrIGHDp3TEscSfxLFuZGEgZWtyYW5kYSBiaXIgPGNvZGU+SFdJRDwvY29kZT4ga29kdSBnw7ZyZWNla3Npbi4gQnUg',
'a29kdSBzYXTEsW4gYWxkxLHEn8SxbiB5ZXJkZW4gZ8O2bmRlcmlwIGthcsWfxLFsxLHEn8SxbmRhIHNhbmEgw7Z6ZWwgYmlyIGFu',
'YWh0YXIgYWzEsXlvcnN1bjsgYW5haHRhcsSxIGdpcmlwIGFrdGl2ZSBlZGl5b3JzdW4uPC9wPgogICAgPC9kaXY+CgogICAgPGZv',
'b3Rlcj5BcGV4IENsZWFuZXIgwrcgV2luZG93cyBpw6dpbiBQQyBiYWvEsW0gYXJhY8SxPC9mb290ZXI+CiAgPC9kaXY+CjwvYm9k',
'eT4KPC9odG1sPgo='
].join('');
const ADMIN_HTML_B64 = [
'PCFkb2N0eXBlIGh0bWw+CjxodG1sIGxhbmc9InRyIj4KPGhlYWQ+CjxtZXRhIGNoYXJzZXQ9InV0Zi04Ij4KPG1ldGEgbmFtZT0i',
'dmlld3BvcnQiIGNvbnRlbnQ9IndpZHRoPWRldmljZS13aWR0aCwgaW5pdGlhbC1zY2FsZT0xIj4KPHRpdGxlPkFwZXggQ2xlYW5l',
'ciDCtyBMaXNhbnMgUGFuZWxpPC90aXRsZT4KPGxpbmsgcmVsPSJpY29uIiBocmVmPSJkYXRhOiwiPgo8bGluayByZWw9InByZWNv',
'bm5lY3QiIGhyZWY9Imh0dHBzOi8vZm9udHMuZ29vZ2xlYXBpcy5jb20iPgo8bGluayByZWw9InByZWNvbm5lY3QiIGhyZWY9Imh0',
'dHBzOi8vZm9udHMuZ3N0YXRpYy5jb20iIGNyb3Nzb3JpZ2luPgo8bGluayBocmVmPSJodHRwczovL2ZvbnRzLmdvb2dsZWFwaXMu',
'Y29tL2NzczI/ZmFtaWx5PVNwYWNlK0dyb3Rlc2s6d2dodEA1MDA7NjAwOzcwMCZmYW1pbHk9SW50ZXI6d2dodEA0MDA7NTAwOzYw',
'MCZmYW1pbHk9SmV0QnJhaW5zK01vbm86d2dodEA1MDAmZGlzcGxheT1zd2FwIiByZWw9InN0eWxlc2hlZXQiPgo8c3R5bGU+CiAg',
'OnJvb3R7CiAgICAtLWJnLTA6IzA1MDkxMzsKICAgIC0tYmctMTojMEIxNDMwOwogICAgLS12ZWluLTI6IzFFNjNENjsKICAgIC0t',
'dmVpbi0zOiMwMEM4RkY7CiAgICAtLXN1cmZhY2U6IzBGMUEzOGNjOwogICAgLS1ib3JkZXI6IzI0MzQ1RTsKICAgIC0tdGV4dC0w',
'OiNFREYzRkY7CiAgICAtLXRleHQtMTojQUVDMEVDOwogICAgLS10ZXh0LTI6IzZFODBBQzsKICAgIC0tb2s6IzM2RDM5OTsKICAg',
'IC0tZGFuZ2VyOiNGRjVENkM7CiAgICAtLXJhZGl1czoxNHB4OwogICAgZm9udC1zaXplOjE2cHg7CiAgfQogICp7Ym94LXNpemlu',
'Zzpib3JkZXItYm94O30KICBodG1sLGJvZHl7aGVpZ2h0OjEwMCU7fQogIGJvZHl7CiAgICBtYXJnaW46MDsgbWluLWhlaWdodDox',
'MDAlOyBiYWNrZ3JvdW5kOnZhcigtLWJnLTApOyBjb2xvcjp2YXIoLS10ZXh0LTApOwogICAgZm9udC1mYW1pbHk6J0ludGVyJyxz',
'eXN0ZW0tdWksc2Fucy1zZXJpZjsgcG9zaXRpb246cmVsYXRpdmU7IG92ZXJmbG93LXg6aGlkZGVuOwogIH0KICAudmVpbnN7CiAg',
'ICBwb3NpdGlvbjpmaXhlZDsgaW5zZXQ6MDsgei1pbmRleDowOyBvdmVyZmxvdzpoaWRkZW47IHBvaW50ZXItZXZlbnRzOm5vbmU7',
'CiAgICBiYWNrZ3JvdW5kOgogICAgICByYWRpYWwtZ3JhZGllbnQoMTEwMHB4IDcwMHB4IGF0IDEyJSAtMTAlLCAjMEUyMDUwIDAl',
'LCB0cmFuc3BhcmVudCA2MCUpLAogICAgICByYWRpYWwtZ3JhZGllbnQoOTAwcHggNjAwcHggYXQgMTEwJSAxMCUsICMwQTE3MzMg',
'MCUsIHRyYW5zcGFyZW50IDU1JSksCiAgICAgIGxpbmVhci1ncmFkaWVudCgxNjBkZWcsIHZhcigtLWJnLTApIDAlLCB2YXIoLS1i',
'Zy0xKSA0OCUsIHZhcigtLWJnLTApIDEwMCUpOwogIH0KICAudmVpbi1ibG9iewogICAgcG9zaXRpb246YWJzb2x1dGU7IGJvcmRl',
'ci1yYWRpdXM6NTAlOyBmaWx0ZXI6Ymx1cig2MHB4KTsgb3BhY2l0eTouNTU7CiAgICBiYWNrZ3JvdW5kOnJhZGlhbC1ncmFkaWVu',
'dChjaXJjbGUgYXQgMzAlIDMwJSwgdmFyKC0tdmVpbi0zKSwgdmFyKC0tdmVpbi0yKSA0NSUsIHRyYW5zcGFyZW50IDcyJSk7CiAg',
'ICBhbmltYXRpb246ZHJpZnQgMjJzIGVhc2UtaW4tb3V0IGluZmluaXRlOwogIH0KICAudmVpbi1ibG9iLmIxeyB3aWR0aDo2MjBw',
'eDsgaGVpZ2h0OjYyMHB4OyB0b3A6LTE4MHB4OyBsZWZ0Oi0xMjBweDsgYW5pbWF0aW9uLWR1cmF0aW9uOjI2czsgfQogIC52ZWlu',
'LWJsb2IuYjJ7IHdpZHRoOjQ4MHB4OyBoZWlnaHQ6NDgwcHg7IGJvdHRvbTotMTYwcHg7IHJpZ2h0Oi04MHB4OyBhbmltYXRpb24t',
'ZHVyYXRpb246MTlzOyBhbmltYXRpb24tZGVsYXk6LTZzOyBvcGFjaXR5Oi40OyB9CiAgLnZlaW4tYmxvYi5iM3sgd2lkdGg6MzYw',
'cHg7IGhlaWdodDozNjBweDsgdG9wOjM1JTsgbGVmdDo1NSU7IGFuaW1hdGlvbi1kdXJhdGlvbjozMXM7IGFuaW1hdGlvbi1kZWxh',
'eTotMTFzOyBvcGFjaXR5Oi4zMjsgfQogIEBrZXlmcmFtZXMgZHJpZnR7IDAlLDEwMCV7IHRyYW5zZm9ybTp0cmFuc2xhdGUoMCww',
'KSBzY2FsZSgxKTt9IDUwJXsgdHJhbnNmb3JtOnRyYW5zbGF0ZSg0JSwtNiUpIHNjYWxlKDEuMDgpO30gfQogIEBtZWRpYSAocHJl',
'ZmVycy1yZWR1Y2VkLW1vdGlvbjogcmVkdWNlKXsgLnZlaW4tYmxvYnsgYW5pbWF0aW9uOm5vbmU7IH0gfQoKICAud3JhcHsgcG9z',
'aXRpb246cmVsYXRpdmU7IHotaW5kZXg6MTsgbWF4LXdpZHRoOjEwNDBweDsgbWFyZ2luOjAgYXV0bzsgcGFkZGluZzo0MHB4IDI0',
'cHggODBweDsgfQogIC50b3BiYXJ7IGRpc3BsYXk6ZmxleDsgYWxpZ24taXRlbXM6Y2VudGVyOyBqdXN0aWZ5LWNvbnRlbnQ6c3Bh',
'Y2UtYmV0d2VlbjsgbWFyZ2luLWJvdHRvbTozNHB4OyB9CiAgLmJyYW5keyBkaXNwbGF5OmZsZXg7IGFsaWduLWl0ZW1zOmNlbnRl',
'cjsgZ2FwOjEycHg7IH0KICAuYnJhbmQtbWFya3sKICAgIHdpZHRoOjM0cHg7IGhlaWdodDozNHB4OyBib3JkZXItcmFkaXVzOjEw',
'cHg7CiAgICBiYWNrZ3JvdW5kOmxpbmVhci1ncmFkaWVudCgxMzVkZWcsIHZhcigtLXZlaW4tMyksIHZhcigtLXZlaW4tMikpOwog',
'ICAgZGlzcGxheTpmbGV4OyBhbGlnbi1pdGVtczpjZW50ZXI7IGp1c3RpZnktY29udGVudDpjZW50ZXI7IGJveC1zaGFkb3c6MCAw',
'IDAgMXB4ICNmZmZmZmYyMiBpbnNldDsKICB9CiAgLmJyYW5kLW1hcmsgc3ZneyB3aWR0aDoxOHB4OyBoZWlnaHQ6MThweDsgfQog',
'IC5icmFuZC1uYW1leyBmb250LWZhbWlseTonU3BhY2UgR3JvdGVzaycsc2Fucy1zZXJpZjsgZm9udC13ZWlnaHQ6NzAwOyBmb250',
'LXNpemU6MS4xNXJlbTsgbGV0dGVyLXNwYWNpbmc6LjJweDsgfQogIC5icmFuZC1zdWJ7IGZvbnQtc2l6ZTouNzhyZW07IGNvbG9y',
'OnZhcigtLXRleHQtMik7IG1hcmdpbi10b3A6MXB4OyB9CiAgI2J0bkxvZ291dHsgZGlzcGxheTpub25lOyB9CgogIC5jYXJkeyBi',
'YWNrZ3JvdW5kOnZhcigtLXN1cmZhY2UpOyBiYWNrZHJvcC1maWx0ZXI6Ymx1cigxNHB4KTsgYm9yZGVyOjFweCBzb2xpZCB2YXIo',
'LS1ib3JkZXIpOyBib3JkZXItcmFkaXVzOnZhcigtLXJhZGl1cyk7IHBhZGRpbmc6MjZweDsgfQoKICAjbG9naW5WaWV3eyBtYXgt',
'd2lkdGg6MzgwcHg7IG1hcmdpbjoxMHZoIGF1dG8gMDsgfQogICNsb2dpblZpZXcgaDF7IGZvbnQtZmFtaWx5OidTcGFjZSBHcm90',
'ZXNrJyxzYW5zLXNlcmlmOyBmb250LXNpemU6MS40cmVtOyBtYXJnaW46MCAwIDZweDsgfQogICNsb2dpblZpZXcgcHsgY29sb3I6',
'dmFyKC0tdGV4dC0xKTsgZm9udC1zaXplOi45cmVtOyBtYXJnaW46MCAwIDIycHg7IGxpbmUtaGVpZ2h0OjEuNTsgfQogIGxhYmVs',
'eyBkaXNwbGF5OmJsb2NrOyBmb250LXNpemU6Ljc4cmVtOyBjb2xvcjp2YXIoLS10ZXh0LTEpOyBtYXJnaW46MTRweCAwIDZweDsg',
'fQogIGlucHV0W3R5cGU9dGV4dF0sIGlucHV0W3R5cGU9cGFzc3dvcmRdewogICAgd2lkdGg6MTAwJTsgcGFkZGluZzoxMXB4IDEz',
'cHg7IGJvcmRlci1yYWRpdXM6MTBweDsgYm9yZGVyOjFweCBzb2xpZCB2YXIoLS1ib3JkZXIpOwogICAgYmFja2dyb3VuZDojMEEx',
'MzMwOyBjb2xvcjp2YXIoLS10ZXh0LTApOyBmb250LWZhbWlseTonSW50ZXInLHNhbnMtc2VyaWY7IGZvbnQtc2l6ZTouOTJyZW07',
'IG91dGxpbmU6bm9uZTsKICB9CiAgaW5wdXQ6Zm9jdXN7IGJvcmRlci1jb2xvcjp2YXIoLS12ZWluLTMpOyBib3gtc2hhZG93OjAg',
'MCAwIDNweCAjMDBjOGZmMjI7IH0KICBidXR0b257CiAgICBmb250LWZhbWlseTonSW50ZXInLHNhbnMtc2VyaWY7IGZvbnQtd2Vp',
'Z2h0OjYwMDsgZm9udC1zaXplOi44OHJlbTsgYm9yZGVyOm5vbmU7IGJvcmRlci1yYWRpdXM6MTBweDsKICAgIGN1cnNvcjpwb2lu',
'dGVyOyBwYWRkaW5nOjExcHggMThweDsgdHJhbnNpdGlvbjp0cmFuc2Zvcm0gLjEycyBlYXNlLCBvcGFjaXR5IC4xMnMgZWFzZSwg',
'YmFja2dyb3VuZCAuMTVzIGVhc2U7CiAgfQogIGJ1dHRvbjphY3RpdmV7IHRyYW5zZm9ybTpzY2FsZSguOTcpOyB9CiAgLmJ0bi1w',
'cmltYXJ5eyBiYWNrZ3JvdW5kOmxpbmVhci1ncmFkaWVudCgxMzVkZWcsIHZhcigtLXZlaW4tMyksIHZhcigtLXZlaW4tMikpOyBj',
'b2xvcjojMDYxMTJBOyB9CiAgLmJ0bi1wcmltYXJ5OmhvdmVyeyBvcGFjaXR5Oi45MjsgfQogIC5idG4tZ2hvc3R7IGJhY2tncm91',
'bmQ6IzFCMkE1MjsgY29sb3I6dmFyKC0tdGV4dC0wKTsgfQogIC5idG4tZ2hvc3Q6aG92ZXJ7IGJhY2tncm91bmQ6IzIyMzM2Mzsg',
'fQogIC5idG4tZGFuZ2VyeyBiYWNrZ3JvdW5kOiMzOTE2MjA7IGNvbG9yOiNGRjlDQTY7IH0KICAuYnRuLWRhbmdlcjpob3Zlcnsg',
'YmFja2dyb3VuZDojNGExYTI3OyB9CiAgLmJ0bi1zbXsgcGFkZGluZzo3cHggMTJweDsgZm9udC1zaXplOi43OHJlbTsgfQogICNs',
'b2dpbkVycnsgY29sb3I6dmFyKC0tZGFuZ2VyKTsgZm9udC1zaXplOi44NHJlbTsgbWluLWhlaWdodDoxLjJlbTsgbWFyZ2luLXRv',
'cDoxMHB4OyB9CgogICNwYW5lbFZpZXd7IGRpc3BsYXk6bm9uZTsgfQogIC5zdGF0c3sgZGlzcGxheTpncmlkOyBncmlkLXRlbXBs',
'YXRlLWNvbHVtbnM6cmVwZWF0KDMsMWZyKTsgZ2FwOjE0cHg7IG1hcmdpbi1ib3R0b206MjJweDsgfQogIC5zdGF0eyBwYWRkaW5n',
'OjE4cHggMjBweDsgfQogIC5zdGF0IGJ7IGRpc3BsYXk6YmxvY2s7IGZvbnQtZmFtaWx5OidTcGFjZSBHcm90ZXNrJyxzYW5zLXNl',
'cmlmOyBmb250LXNpemU6MS43cmVtOyB9CiAgLnN0YXQgc3BhbnsgY29sb3I6dmFyKC0tdGV4dC0yKTsgZm9udC1zaXplOi44cmVt',
'OyB9CgogIC5nZW4tcm93eyBkaXNwbGF5OmZsZXg7IGdhcDoxMHB4OyBhbGlnbi1pdGVtczpmbGV4LWVuZDsgbWFyZ2luLWJvdHRv',
'bToyMnB4OyBmbGV4LXdyYXA6d3JhcDsgfQogIC5nZW4tcm93IC5maWVsZHsgZmxleDoxOyBtaW4td2lkdGg6MTgwcHg7IH0KICAu',
'Z2VuLXJvdyBsYWJlbHsgbWFyZ2luOjAgMCA2cHg7IH0KCiAgdGFibGV7IHdpZHRoOjEwMCU7IGJvcmRlci1jb2xsYXBzZTpjb2xs',
'YXBzZTsgZm9udC1zaXplOi44NnJlbTsgfQogIHRoeyB0ZXh0LWFsaWduOmxlZnQ7IGNvbG9yOnZhcigtLXRleHQtMik7IGZvbnQt',
'd2VpZ2h0OjUwMDsgZm9udC1zaXplOi43NHJlbTsgcGFkZGluZzowIDEwcHggMTBweDsgYm9yZGVyLWJvdHRvbToxcHggc29saWQg',
'dmFyKC0tYm9yZGVyKTsgfQogIHRkeyBwYWRkaW5nOjEycHggMTBweDsgYm9yZGVyLWJvdHRvbToxcHggc29saWQgIzFDMkE1MDsg',
'dmVydGljYWwtYWxpZ246bWlkZGxlOyB9CiAgdHI6bGFzdC1jaGlsZCB0ZHsgYm9yZGVyLWJvdHRvbTpub25lOyB9CiAgLmt7IGZv',
'bnQtZmFtaWx5OidKZXRCcmFpbnMgTW9ubycsbW9ub3NwYWNlOyBsZXR0ZXItc3BhY2luZzouM3B4OyB9CiAgLmh3aWR7IGZvbnQt',
'ZmFtaWx5OidKZXRCcmFpbnMgTW9ubycsbW9ub3NwYWNlOyBjb2xvcjp2YXIoLS10ZXh0LTEpOyBmb250LXNpemU6Ljc4cmVtOyB9',
'CiAgLnBpbGx7IGRpc3BsYXk6aW5saW5lLWZsZXg7IGFsaWduLWl0ZW1zOmNlbnRlcjsgZ2FwOjZweDsgcGFkZGluZzozcHggMTBw',
'eDsgYm9yZGVyLXJhZGl1czo5OTlweDsgZm9udC1zaXplOi43MnJlbTsgZm9udC13ZWlnaHQ6NjAwOyB9CiAgLnBpbGwuZnJlZXsg',
'YmFja2dyb3VuZDojMTMzMDVhOyBjb2xvcjojOWNjOGZmOyB9CiAgLnBpbGwuYm91bmR7IGJhY2tncm91bmQ6IzExM2EyYzsgY29s',
'b3I6dmFyKC0tb2spOyB9CiAgLnBpbGwub2ZmeyBiYWNrZ3JvdW5kOiMzYTEzMjA7IGNvbG9yOnZhcigtLWRhbmdlcik7IH0KICAu',
'cm93LWFjdGlvbnN7IGRpc3BsYXk6ZmxleDsgZ2FwOjZweDsgZmxleC13cmFwOndyYXA7IH0KICAuZW1wdHl7IHRleHQtYWxpZ246',
'Y2VudGVyOyBjb2xvcjp2YXIoLS10ZXh0LTIpOyBwYWRkaW5nOjQwcHggMDsgfQogIC5ub3RleyBmb250LXNpemU6Ljc4cmVtOyBj',
'b2xvcjp2YXIoLS10ZXh0LTIpOyBtYXJnaW4tdG9wOjEwcHg7IGxpbmUtaGVpZ2h0OjEuNTsgfQogIC50b2FzdHsKICAgIHBvc2l0',
'aW9uOmZpeGVkOyBsZWZ0OjUwJTsgYm90dG9tOjI2cHg7IHRyYW5zZm9ybTp0cmFuc2xhdGVYKC01MCUpIHRyYW5zbGF0ZVkoMjBw',
'eCk7CiAgICBiYWNrZ3JvdW5kOiMwRTFBM0E7IGJvcmRlcjoxcHggc29saWQgdmFyKC0tYm9yZGVyKTsgY29sb3I6dmFyKC0tdGV4',
'dC0wKTsKICAgIHBhZGRpbmc6MTFweCAxOHB4OyBib3JkZXItcmFkaXVzOjEwcHg7IGZvbnQtc2l6ZTouODRyZW07IG9wYWNpdHk6',
'MDsKICAgIHRyYW5zaXRpb246b3BhY2l0eSAuMnMgZWFzZSwgdHJhbnNmb3JtIC4ycyBlYXNlOyB6LWluZGV4OjEwOyBwb2ludGVy',
'LWV2ZW50czpub25lOwogIH0KICAudG9hc3Quc2hvd3sgb3BhY2l0eToxOyB0cmFuc2Zvcm06dHJhbnNsYXRlWCgtNTAlKSB0cmFu',
'c2xhdGVZKDApOyB9Cjwvc3R5bGU+CjwvaGVhZD4KPGJvZHk+CiAgPGRpdiBjbGFzcz0idmVpbnMiPjxkaXYgY2xhc3M9InZlaW4t',
'YmxvYiBiMSI+PC9kaXY+PGRpdiBjbGFzcz0idmVpbi1ibG9iIGIyIj48L2Rpdj48ZGl2IGNsYXNzPSJ2ZWluLWJsb2IgYjMiPjwv',
'ZGl2PjwvZGl2PgoKICA8ZGl2IGNsYXNzPSJ3cmFwIj4KICAgIDxkaXYgY2xhc3M9InRvcGJhciI+CiAgICAgIDxkaXYgY2xhc3M9',
'ImJyYW5kIj4KICAgICAgICA8ZGl2IGNsYXNzPSJicmFuZC1tYXJrIj48c3ZnIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9u',
'ZSI+PHBhdGggZD0iTTEyLDIgTDE0LDEwIEwyMiwxMiBMMTQsMTQgTDEyLDIyIEwxMCwxNCBMMiwxMiBMMTAsMTAgWiIgZmlsbD0i',
'd2hpdGUiLz48L3N2Zz48L2Rpdj4KICAgICAgICA8ZGl2PgogICAgICAgICAgPGRpdiBjbGFzcz0iYnJhbmQtbmFtZSI+QXBleCBD',
'bGVhbmVyPC9kaXY+CiAgICAgICAgICA8ZGl2IGNsYXNzPSJicmFuZC1zdWIiPkxpc2FucyB5w7ZuZXRpbSBwYW5lbGk8L2Rpdj4K',
'ICAgICAgICA8L2Rpdj4KICAgICAgPC9kaXY+CiAgICAgIDxidXR0b24gaWQ9ImJ0bkxvZ291dCIgY2xhc3M9ImJ0bi1naG9zdCBi',
'dG4tc20iPsOHxLFrxLHFnyB5YXA8L2J1dHRvbj4KICAgIDwvZGl2PgoKICAgIDxkaXYgaWQ9ImxvZ2luVmlldyIgY2xhc3M9ImNh',
'cmQiPgogICAgICA8aDE+UGFuZWxlIGdpcmnFnzwvaDE+CiAgICAgIDxwPkxpc2FucyBhbmFodGFybGFyxLFuxLEgZ8O2csO8bnTD',
'vGxlbWVrLCB5ZW5pIGFuYWh0YXIgw7xyZXRtZWsgdmUgSFdJRCBraWxpdGxlcmluaSB5w7ZuZXRtZWsgacOnaW4gZ2lyacWfIHlh',
'cC48L3A+CiAgICAgIDxsYWJlbCBmb3I9InVzZXIiPkt1bGxhbsSxY8SxIGFkxLE8L2xhYmVsPgogICAgICA8aW5wdXQgaWQ9InVz',
'ZXIiIHR5cGU9InRleHQiIGF1dG9jb21wbGV0ZT0idXNlcm5hbWUiIHZhbHVlPSJhZG1pbiI+CiAgICAgIDxsYWJlbCBmb3I9InBh',
'c3MiPsWeaWZyZTwvbGFiZWw+CiAgICAgIDxpbnB1dCBpZD0icGFzcyIgdHlwZT0icGFzc3dvcmQiIGF1dG9jb21wbGV0ZT0iY3Vy',
'cmVudC1wYXNzd29yZCI+CiAgICAgIDxkaXYgaWQ9ImxvZ2luRXJyIj48L2Rpdj4KICAgICAgPGJ1dHRvbiBpZD0iYnRuTG9naW4i',
'IGNsYXNzPSJidG4tcHJpbWFyeSIgc3R5bGU9IndpZHRoOjEwMCU7IG1hcmdpbi10b3A6MTZweDsiPkdpcmnFnyB5YXA8L2J1dHRv',
'bj4KICAgIDwvZGl2PgoKICAgIDxkaXYgaWQ9InBhbmVsVmlldyI+CiAgICAgIDxkaXYgY2xhc3M9InN0YXRzIj4KICAgICAgICA8',
'ZGl2IGNsYXNzPSJjYXJkIHN0YXQiPjxiIGlkPSJzdGF0VG90YWwiPjA8L2I+PHNwYW4+VG9wbGFtIGFuYWh0YXI8L3NwYW4+PC9k',
'aXY+CiAgICAgICAgPGRpdiBjbGFzcz0iY2FyZCBzdGF0Ij48YiBpZD0ic3RhdEJvdW5kIj4wPC9iPjxzcGFuPkJpciBjaWhhemEg',
'a2lsaXRsaTwvc3Bhbj48L2Rpdj4KICAgICAgICA8ZGl2IGNsYXNzPSJjYXJkIHN0YXQiPjxiIGlkPSJzdGF0RnJlZSI+MDwvYj48',
'c3Bhbj5Cb8WfdGEgKGt1bGxhbsSxbG1hecSxIGJla2xpeW9yKTwvc3Bhbj48L2Rpdj4KICAgICAgPC9kaXY+CgogICAgICA8ZGl2',
'IGNsYXNzPSJjYXJkIiBzdHlsZT0ibWFyZ2luLWJvdHRvbToyMnB4OyI+CiAgICAgICAgPGRpdiBjbGFzcz0iZ2VuLXJvdyI+CiAg',
'ICAgICAgICA8ZGl2IGNsYXNzPSJmaWVsZCI+CiAgICAgICAgICAgIDxsYWJlbCBmb3I9Im5vdGUiPk5vdCAob3BzaXlvbmVsIOKA',
'lCDDtnJuLiBtw7zFn3RlcmkgYWTEsSk8L2xhYmVsPgogICAgICAgICAgICA8aW5wdXQgaWQ9Im5vdGUiIHR5cGU9InRleHQiIHBs',
'YWNlaG9sZGVyPSLDtnIuIERpc2NvcmQ6IG11c3RlcmkjMTIzNCI+CiAgICAgICAgICA8L2Rpdj4KICAgICAgICAgIDxidXR0b24g',
'aWQ9ImJ0bkdlbmVyYXRlIiBjbGFzcz0iYnRuLXByaW1hcnkiPisgWWVuaSBhbmFodGFyIMO8cmV0PC9idXR0b24+CiAgICAgICAg',
'PC9kaXY+CiAgICAgICAgPGRpdiBjbGFzcz0ibm90ZSI+w5xyZXRpbGVuIGFuYWh0YXIgc2FiaXR0aXIg4oCUIGRlxJ9pxZ9tZXou',
'IMSwbGsgYcOnxLFsYW4gcHJvZ3JhbWRhIGhhbmdpIFBDJ3llIChIV0lEKSBnaXJpbGlyc2UgbyBhbmFodGFyIG8gUEMneWUga2ls',
'aXRsZW5pci4gTcO8xZ90ZXJpIFBDIGRlxJ9pxZ90aXJpcnNlIGHFn2HEn8SxZGFuICJIV0lEIHPEsWbEsXJsYSIgaWxlIGFuYWh0',
'YXLEsSB0ZWtyYXIgc2VyYmVzdCBixLFyYWthYmlsaXJzaW4uPC9kaXY+CiAgICAgIDwvZGl2PgoKICAgICAgPGRpdiBjbGFzcz0i',
'Y2FyZCI+CiAgICAgICAgPHRhYmxlPgogICAgICAgICAgPHRoZWFkPjx0cj48dGg+QW5haHRhcjwvdGg+PHRoPkR1cnVtPC90aD48',
'dGg+SFdJRDwvdGg+PHRoPk5vdDwvdGg+PHRoPk9sdcWfdHVybWE8L3RoPjx0aD48L3RoPjwvdHI+PC90aGVhZD4KICAgICAgICAg',
'IDx0Ym9keSBpZD0ia2V5Um93cyI+PC90Ym9keT4KICAgICAgICA8L3RhYmxlPgogICAgICAgIDxkaXYgaWQ9ImVtcHR5TXNnIiBj',
'bGFzcz0iZW1wdHkiIHN0eWxlPSJkaXNwbGF5Om5vbmU7Ij5IZW7DvHogYW5haHRhciB5b2suIFl1a2FyxLFkYW4gaWxrIGFuYWh0',
'YXLEsW7EsSDDvHJldC48L2Rpdj4KICAgICAgPC9kaXY+CiAgICA8L2Rpdj4KICA8L2Rpdj4KCiAgPGRpdiBpZD0idG9hc3QiIGNs',
'YXNzPSJ0b2FzdCI+PC9kaXY+Cgo8c2NyaXB0Pgpjb25zdCAkID0gKHMpID0+IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3Iocyk7Cmxl',
'dCB0b2FzdFRpbWVyOwpmdW5jdGlvbiB0b2FzdChtc2cpewogIGNvbnN0IHQgPSAkKCcjdG9hc3QnKTsgdC50ZXh0Q29udGVudCA9',
'IG1zZzsgdC5jbGFzc0xpc3QuYWRkKCdzaG93Jyk7CiAgY2xlYXJUaW1lb3V0KHRvYXN0VGltZXIpOyB0b2FzdFRpbWVyID0gc2V0',
'VGltZW91dCgoKSA9PiB0LmNsYXNzTGlzdC5yZW1vdmUoJ3Nob3cnKSwgMjYwMCk7Cn0KYXN5bmMgZnVuY3Rpb24gYXBpKHBhdGgs',
'IGJvZHkpewogIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKHBhdGgsIHsgbWV0aG9kOidQT1NUJywgaGVhZGVyczp7J0NvbnRlbnQt',
'VHlwZSc6J2FwcGxpY2F0aW9uL2pzb24nfSwgYm9keTogSlNPTi5zdHJpbmdpZnkoYm9keSB8fCB7fSkgfSk7CiAgY29uc3QgZGF0',
'YSA9IGF3YWl0IHJlcy5qc29uKCkuY2F0Y2goKCkgPT4gKHsgb2s6ZmFsc2UsIGVycm9yOidTdW51Y3VkYW4gZ2XDp2Vyc2l6IHlh',
'bsSxdCcgfSkpOwogIGlmICghcmVzLm9rICYmICFkYXRhLmVycm9yKSBkYXRhLmVycm9yID0gJ8Swc3RlayBiYcWfYXLEsXPEsXog',
'KCcgKyByZXMuc3RhdHVzICsgJyknOwogIHJldHVybiBkYXRhOwp9CmFzeW5jIGZ1bmN0aW9uIGFwaUdldChwYXRoKXsKICBjb25z',
'dCByZXMgPSBhd2FpdCBmZXRjaChwYXRoKTsKICByZXR1cm4gcmVzLmpzb24oKS5jYXRjaCgoKSA9PiAoeyBvazpmYWxzZSB9KSk7',
'Cn0KZnVuY3Rpb24gc2hvd1BhbmVsKCl7CiAgJCgnI2xvZ2luVmlldycpLnN0eWxlLmRpc3BsYXkgPSAnbm9uZSc7CiAgJCgnI3Bh',
'bmVsVmlldycpLnN0eWxlLmRpc3BsYXkgPSAnYmxvY2snOwogICQoJyNidG5Mb2dvdXQnKS5zdHlsZS5kaXNwbGF5ID0gJ2lubGlu',
'ZS1ibG9jayc7CiAgbG9hZEtleXMoKTsKfQpmdW5jdGlvbiBzaG93TG9naW4oKXsKICAkKCcjbG9naW5WaWV3Jykuc3R5bGUuZGlz',
'cGxheSA9ICdibG9jayc7CiAgJCgnI3BhbmVsVmlldycpLnN0eWxlLmRpc3BsYXkgPSAnbm9uZSc7CiAgJCgnI2J0bkxvZ291dCcp',
'LnN0eWxlLmRpc3BsYXkgPSAnbm9uZSc7Cn0KJCgnI2J0bkxvZ2luJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBhc3luYyAo',
'KSA9PiB7CiAgJCgnI2xvZ2luRXJyJykudGV4dENvbnRlbnQgPSAnJzsKICBjb25zdCB1c2VyID0gJCgnI3VzZXInKS52YWx1ZS50',
'cmltKCk7CiAgY29uc3QgcGFzc3dvcmQgPSAkKCcjcGFzcycpLnZhbHVlOwogIGNvbnN0IHIgPSBhd2FpdCBhcGkoJy9hcGkvbG9n',
'aW4nLCB7IHVzZXIsIHBhc3N3b3JkIH0pOwogIGlmIChyLm9rKSB7ICQoJyNwYXNzJykudmFsdWU9Jyc7IHNob3dQYW5lbCgpOyB9',
'CiAgZWxzZSAkKCcjbG9naW5FcnInKS50ZXh0Q29udGVudCA9IHIuZXJyb3IgfHwgJ0dpcmnFnyBiYcWfYXLEsXPEsXouJzsKfSk7',
'CiQoJyNwYXNzJykuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7IGlmIChlLmtleSA9PT0gJ0VudGVyJykgJCgn',
'I2J0bkxvZ2luJykuY2xpY2soKTsgfSk7CiQoJyNidG5Mb2dvdXQnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIGFzeW5jICgp',
'ID0+IHsgYXdhaXQgYXBpKCcvYXBpL2xvZ291dCcpOyBzaG93TG9naW4oKTsgfSk7CiQoJyNidG5HZW5lcmF0ZScpLmFkZEV2ZW50',
'TGlzdGVuZXIoJ2NsaWNrJywgYXN5bmMgKCkgPT4gewogIGNvbnN0IG5vdGUgPSAkKCcjbm90ZScpLnZhbHVlLnRyaW0oKTsKICBj',
'b25zdCByID0gYXdhaXQgYXBpKCcvYXBpL2tleXMvZ2VuZXJhdGUnLCB7IG5vdGUgfSk7CiAgaWYgKHIub2spIHsgJCgnI25vdGUn',
'KS52YWx1ZT0nJzsgdG9hc3QoJ1llbmkgYW5haHRhciDDvHJldGlsZGk6ICcgKyByLmtleSk7IGxvYWRLZXlzKCk7IH0KICBlbHNl',
'IHRvYXN0KHIuZXJyb3IgfHwgJ8OccmV0aWxlbWVkaS4nKTsKfSk7CmZ1bmN0aW9uIGZtdERhdGUoaXNvKXsKICBpZiAoIWlzbykg',
'cmV0dXJuICfigJQnOwogIGNvbnN0IGQgPSBuZXcgRGF0ZShpc28pOwogIHJldHVybiBkLnRvTG9jYWxlRGF0ZVN0cmluZygndHIt',
'VFInKSArICcgJyArIGQudG9Mb2NhbGVUaW1lU3RyaW5nKCd0ci1UUicsIHtob3VyOicyLWRpZ2l0JywgbWludXRlOicyLWRpZ2l0',
'J30pOwp9CmFzeW5jIGZ1bmN0aW9uIGxvYWRLZXlzKCl7CiAgY29uc3QgciA9IGF3YWl0IGFwaUdldCgnL2FwaS9rZXlzJyk7CiAg',
'aWYgKCFyLm9rKSB7IHNob3dMb2dpbigpOyByZXR1cm47IH0KICBjb25zdCByb3dzID0gci5rZXlzIHx8IFtdOwogICQoJyNzdGF0',
'VG90YWwnKS50ZXh0Q29udGVudCA9IHJvd3MubGVuZ3RoOwogICQoJyNzdGF0Qm91bmQnKS50ZXh0Q29udGVudCA9IHJvd3MuZmls',
'dGVyKGsgPT4gay5od2lkKS5sZW5ndGg7CiAgJCgnI3N0YXRGcmVlJykudGV4dENvbnRlbnQgPSByb3dzLmZpbHRlcihrID0+ICFr',
'Lmh3aWQpLmxlbmd0aDsKICAkKCcjZW1wdHlNc2cnKS5zdHlsZS5kaXNwbGF5ID0gcm93cy5sZW5ndGggPyAnbm9uZScgOiAnYmxv',
'Y2snOwogICQoJyNrZXlSb3dzJykuaW5uZXJIVE1MID0gcm93cy5tYXAocmVuZGVyUm93KS5qb2luKCcnKTsKICByb3dzLmZvckVh',
'Y2goayA9PiB7CiAgICBjb25zdCByZXNldEJ0biA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3IoYFtkYXRhLXJlc2V0PSIke2sua2V5',
'fSJdYCk7CiAgICBjb25zdCBhc3NpZ25CdG4gPSBkb2N1bWVudC5xdWVyeVNlbGVjdG9yKGBbZGF0YS1hc3NpZ249IiR7ay5rZXl9',
'Il1gKTsKICAgIGNvbnN0IHRvZ2dsZUJ0biA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3IoYFtkYXRhLXRvZ2dsZT0iJHtrLmtleX0i',
'XWApOwogICAgY29uc3QgZGVsQnRuID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvcihgW2RhdGEtZGVsPSIke2sua2V5fSJdYCk7CiAg',
'ICBpZiAocmVzZXRCdG4pIHJlc2V0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gZG9SZXNldChrLmtleSkpOwog',
'ICAgaWYgKGFzc2lnbkJ0bikgYXNzaWduQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gZG9Bc3NpZ24oay5rZXkp',
'KTsKICAgIGlmICh0b2dnbGVCdG4pIHRvZ2dsZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IGRvVG9nZ2xlKGsu',
'a2V5KSk7CiAgICBpZiAoZGVsQnRuKSBkZWxCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBkb0RlbGV0ZShrLmtl',
'eSkpOwogIH0pOwp9CmZ1bmN0aW9uIHJlbmRlclJvdyhrKXsKICBjb25zdCBzdGF0dXNQaWxsID0gay5kaXNhYmxlZCA/IGA8c3Bh',
'biBjbGFzcz0icGlsbCBvZmYiPkRldnJlIGTEscWfxLE8L3NwYW4+YCA6IChrLmh3aWQgPyBgPHNwYW4gY2xhc3M9InBpbGwgYm91',
'bmQiPktpbGl0bGk8L3NwYW4+YCA6IGA8c3BhbiBjbGFzcz0icGlsbCBmcmVlIj5Cb8WfdGE8L3NwYW4+YCk7CiAgcmV0dXJuIGA8',
'dHI+CiAgICA8dGQgY2xhc3M9ImsiPiR7ay5rZXl9PC90ZD4KICAgIDx0ZD4ke3N0YXR1c1BpbGx9PC90ZD4KICAgIDx0ZCBjbGFz',
'cz0iaHdpZCI+JHtrLmh3aWQgfHwgJ+KAlCd9PC90ZD4KICAgIDx0ZD4ke2subm90ZSA/IGVzY2FwZUh0bWwoay5ub3RlKSA6ICfi',
'gJQnfTwvdGQ+CiAgICA8dGQ+JHtmbXREYXRlKGsuY3JlYXRlZEF0KX08L3RkPgogICAgPHRkPjxkaXYgY2xhc3M9InJvdy1hY3Rp',
'b25zIj4KICAgICAgICA8YnV0dG9uIGNsYXNzPSJidG4tZ2hvc3QgYnRuLXNtIiBkYXRhLXJlc2V0PSIke2sua2V5fSI+SFdJRCBz',
'xLFmxLFybGE8L2J1dHRvbj4KICAgICAgICA8YnV0dG9uIGNsYXNzPSJidG4tZ2hvc3QgYnRuLXNtIiBkYXRhLWFzc2lnbj0iJHtr',
'LmtleX0iPkhXSUQgYXRhPC9idXR0b24+CiAgICAgICAgPGJ1dHRvbiBjbGFzcz0iYnRuLWdob3N0IGJ0bi1zbSIgZGF0YS10b2dn',
'bGU9IiR7ay5rZXl9Ij4ke2suZGlzYWJsZWQgPyAnRXRraW5sZcWfdGlyJyA6ICdEZXZyZSBkxLHFn8SxIGLEsXJhayd9PC9idXR0',
'b24+CiAgICAgICAgPGJ1dHRvbiBjbGFzcz0iYnRuLWRhbmdlciBidG4tc20iIGRhdGEtZGVsPSIke2sua2V5fSI+U2lsPC9idXR0',
'b24+CiAgICA8L2Rpdj48L3RkPgogIDwvdHI+YDsKfQpmdW5jdGlvbiBlc2NhcGVIdG1sKHMpeyByZXR1cm4gcy5yZXBsYWNlKC9b',
'Jjw+IiddL2csIGMgPT4gKHsnJic6JyZhbXA7JywnPCc6JyZsdDsnLCc+JzonJmd0OycsJyInOicmcXVvdDsnLCInIjonJiMzOTsn',
'fVtjXSkpOyB9CmFzeW5jIGZ1bmN0aW9uIGRvUmVzZXQoa2V5KXsKICBpZiAoIWNvbmZpcm0oYCR7a2V5fSBhbmFodGFyxLFuxLFu',
'IEhXSUQga2lsaWRpIGthbGTEsXLEsWxzxLFuIG3EsT9cbkFuYWh0YXIgYmlyIHNvbnJha2kgYcOnxLFsxLHFn3RhIHllbmkgYmly',
'IFBDJ3llIGJhxJ9sYW5hYmlsaXIuYCkpIHJldHVybjsKICBjb25zdCByID0gYXdhaXQgYXBpKCcvYXBpL2tleXMvcmVzZXQnLCB7',
'IGtleSB9KTsKICBpZiAoci5vaykgeyB0b2FzdCgnSFdJRCBzxLFmxLFybGFuZMSxLicpOyBsb2FkS2V5cygpOyB9IGVsc2UgdG9h',
'c3Qoci5lcnJvciB8fCAnU8SxZsSxcmxhbmFtYWTEsS4nKTsKfQphc3luYyBmdW5jdGlvbiBkb0Fzc2lnbihrZXkpewogIGNvbnN0',
'IGh3aWQgPSBwcm9tcHQoYCR7a2V5fSBhbmFodGFyxLFuYSBhdGFuYWNhayBIV0lEJ3lpIHlhcMSxxZ90xLFyIChtw7zFn3Rlcmlu',
'aW4gcHJvZ3JhbSBla3JhbsSxbmRhIGfDtnJkw7zEn8O8IGtvZCk6YCk7CiAgaWYgKCFod2lkKSByZXR1cm47CiAgY29uc3QgciA9',
'IGF3YWl0IGFwaSgnL2FwaS9rZXlzL2Fzc2lnbicsIHsga2V5LCBod2lkIH0pOwogIGlmIChyLm9rKSB7IHRvYXN0KCdIV0lEIGF0',
'YW5kxLEuJyk7IGxvYWRLZXlzKCk7IH0gZWxzZSB0b2FzdChyLmVycm9yIHx8ICdBdGFuYW1hZMSxLicpOwp9CmFzeW5jIGZ1bmN0',
'aW9uIGRvVG9nZ2xlKGtleSl7CiAgY29uc3QgciA9IGF3YWl0IGFwaSgnL2FwaS9rZXlzL3RvZ2dsZScsIHsga2V5IH0pOwogIGlm',
'IChyLm9rKSB7IHRvYXN0KHIuZGlzYWJsZWQgPyAnQW5haHRhciBkZXZyZSBkxLHFn8SxIGLEsXJha8SxbGTEsS4nIDogJ0FuYWh0',
'YXIgZXRraW5sZcWfdGlyaWxkaS4nKTsgbG9hZEtleXMoKTsgfQogIGVsc2UgdG9hc3Qoci5lcnJvciB8fCAnxLDFn2xlbSBiYcWf',
'YXLEsXPEsXouJyk7Cn0KYXN5bmMgZnVuY3Rpb24gZG9EZWxldGUoa2V5KXsKICBpZiAoIWNvbmZpcm0oYCR7a2V5fSBrYWzEsWPE',
'sSBvbGFyYWsgc2lsaW5zaW4gbWk/IEJ1IGnFn2xlbSBnZXJpIGFsxLFuYW1hei5gKSkgcmV0dXJuOwogIGNvbnN0IHIgPSBhd2Fp',
'dCBhcGkoJy9hcGkva2V5cy9kZWxldGUnLCB7IGtleSB9KTsKICBpZiAoci5vaykgeyB0b2FzdCgnQW5haHRhciBzaWxpbmRpLicp',
'OyBsb2FkS2V5cygpOyB9IGVsc2UgdG9hc3Qoci5lcnJvciB8fCAnU2lsaW5lbWVkaS4nKTsKfQpsb2FkS2V5cygpOwo8L3Njcmlw',
'dD4KPC9ib2R5Pgo8L2h0bWw+Cg=='
].join('');
function decodeHtml(b64) { return Buffer.from(b64, 'base64').toString('utf8'); }

// ---------- Ayarlar ----------
const PORT = process.env.PORT || 3000;
const SECRET = process.env.APEX_SECRET || '250d511e0968f3d1b9592f21f1fb5464363fdbea0f8edd31ebf837da5008682e';
const ADMIN_USER = process.env.ADMIN_USER || 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'degistir-bu-sifreyi';
const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'keys.json');
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 saat

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, JSON.stringify({ keys: {} }, null, 2));

// ---------- Basit JSON "veritabani" ----------
function loadDb() {
  try { return JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); }
  catch (e) { return { keys: {} }; }
}
function saveDb(db) {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

// ---------- Yardimci: HMAC tabanli imza ----------
function hmacHex(message) {
  return crypto.createHmac('sha256', SECRET).update(message).digest('hex');
}
function normalizeHwid(hwid) {
  return String(hwid || '').toUpperCase().replace(/[^A-F0-9]/g, '');
}
function makeActivationToken(key, hwid) {
  const h = normalizeHwid(hwid);
  const hex = hmacHex(`${key}|${h}`).toUpperCase().slice(0, 32);
  return hex.match(/.{1,4}/g).join('-');
}
function generateKey() {
  // APEX-XXXX-XXXX-XXXX (buyuk harf + rakam, karistirmasi zor karakterler cikarildi)
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const group = () => Array.from({ length: 4 }, () => alphabet[crypto.randomInt(alphabet.length)]).join('');
  return `APEX-${group()}-${group()}-${group()}`;
}

// ---------- Oturum (cookie) yonetimi - disariya bagimlilik yok ----------
const sessions = new Map(); // token -> { expires }

function createSession() {
  const token = crypto.randomBytes(24).toString('hex');
  sessions.set(token, { expires: Date.now() + SESSION_TTL_MS });
  return token;
}
function isSessionValid(token) {
  const s = sessions.get(token);
  if (!s) return false;
  if (Date.now() > s.expires) { sessions.delete(token); return false; }
  return true;
}
function getCookie(req, name) {
  const header = req.headers.cookie;
  if (!header) return null;
  const parts = header.split(';').map(p => p.trim());
  for (const p of parts) {
    const idx = p.indexOf('=');
    if (idx === -1) continue;
    if (p.slice(0, idx) === name) return decodeURIComponent(p.slice(idx + 1));
  }
  return null;
}
function requireAdmin(req) {
  const token = getCookie(req, 'apex_session');
  return token && isSessionValid(token);
}

// ---------- Istek govdesi okuma ----------
function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    let size = 0;
    req.on('data', chunk => {
      size += chunk.length;
      if (size > 1e6) { reject(new Error('Govde cok buyuk')); req.destroy(); return; }
      data += chunk;
    });
    req.on('end', () => {
      if (!data) return resolve({});
      try { resolve(JSON.parse(data)); }
      catch (e) { reject(new Error('Gecersiz JSON')); }
    });
    req.on('error', reject);
  });
}
function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store'
  });
  res.end(body);
}
// ---------- Rotalar ----------
const server = http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, `http://${req.headers.host}`);
    const p = u.pathname;

    // --- Herkese acik sayfalar (tek dosyaya gomulu, disaridan dosyaya ihtiyac yok) ---
    if (req.method === 'GET' && p === '/') {
      const body = decodeHtml(INDEX_HTML_B64);
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end(body);
    }
    if (req.method === 'GET' && p === '/admin') {
      const body = decodeHtml(ADMIN_HTML_B64);
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end(body);
    }

    // --- Programin (Apex Cleaner) cagirdigi aktivasyon ucu ---
    if (req.method === 'POST' && p === '/api/activate') {
      const body = await readJsonBody(req);
      const key = String(body.key || '').trim().toUpperCase();
      const hwid = normalizeHwid(body.hwid);
      if (!key || !hwid) return sendJson(res, 400, { ok: false, error: 'key ve hwid gerekli' });

      const db = loadDb();
      const rec = db.keys[key];
      if (!rec) return sendJson(res, 404, { ok: false, error: 'Gecersiz lisans anahtari.' });
      if (rec.disabled) return sendJson(res, 403, { ok: false, error: 'Bu anahtar devre disi birakilmis.' });

      if (rec.hwid && rec.hwid !== hwid) {
        return sendJson(res, 409, { ok: false, error: 'Bu anahtar baska bir cihaza kayitli. Yetkiliyle iletisime gec (HWID sifirlama gerekebilir).' });
      }
      if (!rec.hwid) {
        rec.hwid = hwid;
        rec.activatedAt = rec.activatedAt || new Date().toISOString();
        saveDb(db);
      }
      const token = makeActivationToken(key, hwid);
      return sendJson(res, 200, { ok: true, token });
    }

    // --- Admin girisi ---
    if (req.method === 'POST' && p === '/api/login') {
      const body = await readJsonBody(req);
      const user = String(body.user || '');
      const pass = String(body.password || '');
      // sabit zamanli karsilastirma (timing attack'i zorlastirmak icin)
      const ok = crypto.timingSafeEqual(
        Buffer.from(user.padEnd(64)), Buffer.from(ADMIN_USER.padEnd(64))
      ) && crypto.timingSafeEqual(
        Buffer.from(pass.padEnd(128)), Buffer.from(ADMIN_PASSWORD.padEnd(128))
      );
      if (!ok) return sendJson(res, 401, { ok: false, error: 'Kullanici adi veya sifre hatali.' });
      const token = createSession();
      res.setHeader('Set-Cookie', `apex_session=${token}; HttpOnly; Path=/; Max-Age=${SESSION_TTL_MS / 1000}; SameSite=Strict`);
      return sendJson(res, 200, { ok: true });
    }
    if (req.method === 'POST' && p === '/api/logout') {
      const token = getCookie(req, 'apex_session');
      if (token) sessions.delete(token);
      res.setHeader('Set-Cookie', 'apex_session=; HttpOnly; Path=/; Max-Age=0');
      return sendJson(res, 200, { ok: true });
    }

    // --- Asagidaki uclarin hepsi admin oturumu ister ---
    if (p.startsWith('/api/keys')) {
      if (!requireAdmin(req)) return sendJson(res, 401, { ok: false, error: 'Oturum gerekli.' });

      if (req.method === 'GET' && p === '/api/keys') {
        const db = loadDb();
        const list = Object.entries(db.keys).map(([key, rec]) => ({ key, ...rec }));
        list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
        return sendJson(res, 200, { ok: true, keys: list });
      }

      if (req.method === 'POST' && p === '/api/keys/generate') {
        const body = await readJsonBody(req);
        const db = loadDb();
        let key;
        do { key = generateKey(); } while (db.keys[key]);
        db.keys[key] = {
          hwid: null,
          disabled: false,
          note: String(body.note || ''),
          createdAt: new Date().toISOString(),
          activatedAt: null
        };
        saveDb(db);
        return sendJson(res, 200, { ok: true, key });
      }

      if (req.method === 'POST' && p === '/api/keys/reset') {
        const body = await readJsonBody(req);
        const key = String(body.key || '').trim().toUpperCase();
        const db = loadDb();
        if (!db.keys[key]) return sendJson(res, 404, { ok: false, error: 'Anahtar bulunamadi.' });
        db.keys[key].hwid = null;
        db.keys[key].activatedAt = null;
        saveDb(db);
        return sendJson(res, 200, { ok: true });
      }

      if (req.method === 'POST' && p === '/api/keys/assign') {
        const body = await readJsonBody(req);
        const key = String(body.key || '').trim().toUpperCase();
        const hwid = normalizeHwid(body.hwid);
        const db = loadDb();
        if (!db.keys[key]) return sendJson(res, 404, { ok: false, error: 'Anahtar bulunamadi.' });
        if (!hwid) return sendJson(res, 400, { ok: false, error: 'Gecerli bir HWID gir.' });
        db.keys[key].hwid = hwid;
        db.keys[key].activatedAt = new Date().toISOString();
        saveDb(db);
        return sendJson(res, 200, { ok: true });
      }

      if (req.method === 'POST' && p === '/api/keys/toggle') {
        const body = await readJsonBody(req);
        const key = String(body.key || '').trim().toUpperCase();
        const db = loadDb();
        if (!db.keys[key]) return sendJson(res, 404, { ok: false, error: 'Anahtar bulunamadi.' });
        db.keys[key].disabled = !db.keys[key].disabled;
        saveDb(db);
        return sendJson(res, 200, { ok: true, disabled: db.keys[key].disabled });
      }

      if (req.method === 'POST' && p === '/api/keys/delete') {
        const body = await readJsonBody(req);
        const key = String(body.key || '').trim().toUpperCase();
        const db = loadDb();
        delete db.keys[key];
        saveDb(db);
        return sendJson(res, 200, { ok: true });
      }
    }

    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bulunamadi');
  } catch (err) {
    sendJson(res, 500, { ok: false, error: 'Sunucu hatasi: ' + err.message });
  }
});

server.listen(PORT, () => {
  console.log(`Apex Cleaner lisans sunucusu http://localhost:${PORT} adresinde calisiyor`);
  console.log(`Admin paneli:  http://localhost:${PORT}/admin  (kullanici: ${ADMIN_USER})`);
  if (ADMIN_PASSWORD === 'degistir-bu-sifreyi') {
    console.log('!!! UYARI: Varsayilan admin sifresini degistir -> ADMIN_PASSWORD ortam degiskeni');
  }
});
