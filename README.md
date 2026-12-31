# Карта атаки

Открытая учебная платформа по сетям и кибербезопасности на 3D-карте вымышленной компании. Работает в браузере, без сервера и без регистрации. Языки: русский, узбекский, английский.

**O‘zbekcha:** tarmoqlar va kiberxavfsizlik bo‘yicha ochiq o‘quv platformasi, 3D xaritada.
**English:** an open learning platform for networking and cybersecurity on a 3D map of a fictional company.

![Карта атаки](docs/map.png)

## Что внутри

В меню три раздела.

**Учёба.** 8 ступеней, 54 урока, экзамены и сертификаты. Каждый урок: прочитать, попробовать, ответить.

**Практика.** Восемь тренажёров. Каждый при первом входе объясняет, что делать.

| Тренажёр | Что там делают |
| --- | --- |
| Команды | 21 лаборатория: Windows, Cisco, Linux, PowerShell, Docker. Над терминалом живая картинка сети |
| Подсети | Какие адреса живут в одной сети |
| Симулятор атак | 17 атак и меры защиты на 3D-карте |
| Конструктор сети | Сборка сетей с VLAN и поиск поломок |
| Полигон | Одна живая компания: построить, защитить, заметить, восстановить, написать отчёт |
| Лаборатория | Инструменты специалиста: хеши, трафик, Python, журналы |
| Расследование | 5 дел по журналам |
| Дуэль | Пошаговая партия: атака против защиты |

**Справка.** Словарь, атлас (56 схем и 23 модели), сеть, устройства, протоколы, риски, атаки по шагам, графики, стандарты MITRE ATT&CK, D3FEND, NIST и OWASP.

## Как запустить

```bash
python3 -m http.server 8000
```

Потом откройте http://localhost:8000. Сборка и интернет не нужны: библиотека и шрифты лежат в проекте.

Чтобы открыть платформу всем, подойдёт любой хостинг статических файлов, например GitHub Pages.

## Как устроен код

- `index.html` содержит разметку, стили и порядок загрузки файлов.
- Русские файлы лежат в корне, это источник.
- `uz/` и `en/` собираются из русских. Руками их не правят.
- `lib/` содержит three.js r147, `fonts/` шрифты Geist.
- Файлы `*-data.js` содержат уроки и вопросы. Верный ответ всегда первый, на экране порядок перемешан.

| Файл | За что отвечает |
| --- | --- |
| `app.js` | 3D-карта, симулятор, переключение режимов |
| `course.js`, `learn.js` | программа, уроки, экзамены |
| `cli.js`, `labs.js`, `live.js` | учебные терминалы и картинка над ними |
| `viz.js`, `model.js`, `atlas.js` | живые схемы, модели, атлас |
| `range-core.js`, `range.js` | полигон: правила и экран |
| `cases.js`, `ir.js`, `duel-core.js`, `duel.js`, `scene.js` | расследование и дуэль |

## Перевод

```bash
python3 tools/i18n/schemes.py   # схемы к урокам
python3 tools/i18n/build.py     # папки uz/ и en/
```

Новую русскую строку добавляют в `tools/i18n/translations.json`. Непереведённое скрипт напечатает в конце.

## Важно знать

- Компания, адреса и имена вымышлены. Инструкций по взлому и вредного кода здесь нет, платформа учит защите.
- О законах здесь только общие правила, без законов какой-либо страны. Это не юридическая консультация, юрист текст не проверял.
- Сайты в примерах учебные: `example.com` и адреса `.example`. На внешние сайты платформа не ссылается.
- Узбекский перевод ещё не вычитывал носитель языка.
- На настоящих телефонах платформу ещё не проверяли, только на экранах такого же размера.
- Прогресс хранится в браузере участника и никуда не отправляется.

## Чужие части

- three.js r147, лицензия MIT: `lib/three.LICENSE.txt`
- Шрифты Geist и Geist Mono, лицензия SIL OFL: `fonts/geist.LICENSE.txt`
- Названия и номера техник взяты из MITRE ATT&CK и D3FEND. © 2026 The MITRE Corporation. This work is reproduced and distributed with the permission of The MITRE Corporation.
- Названия рисков взяты из списков OWASP Top 10, © OWASP Foundation, лицензия CC BY-SA 4.0

## Ответственность

Это бесплатный учебный материал. Он даётся «как есть», без гарантий, и не заменяет юридическую или профессиональную консультацию. Проект не связан с компаниями, ведомствами и стандартами, которые в нём упомянуты, и не одобрен ими. Названия принадлежат их владельцам. Применяйте знания только в своих сетях или с письменного разрешения хозяина: доступ без разрешения наказуем.

Нашли ошибку или считаете, что материал нарушает ваши права? Откройте Issue в этом репозитории, исправим.

**O‘zbekcha:** bu bepul o‘quv materiali. U «boricha», kafolatsiz beriladi va yuridik yoki professional maslahat o‘rnini bosmaydi. Loyiha unda tilga olingan kompaniya va idoralarga aloqador emas. Bilimni faqat o‘z tarmog‘ingizda yoki egasining yozma ruxsati bilan qo‘llang: ruxsatsiz kirish uchun javobgarlik bor. Xato topsangiz yoki huquqingiz buzilgan deb hisoblasangiz, shu yerda Issue oching, tuzatamiz.

**English:** this is free learning material, provided “as is”, without warranties. It is not legal or professional advice. The project is not affiliated with or endorsed by the companies, agencies and standards it mentions. Use the knowledge only on your own networks or with the owner’s written permission. Found a mistake or think your rights are affected? Open an Issue and we will fix it.

## Лицензия

Код и учебные материалы: Apache License 2.0, см. [LICENSE](LICENSE) и [NOTICE](NOTICE). Чужие части остаются под своими лицензиями.

**O‘zbekcha:** kod va o‘quv materiallari Apache 2.0 litsenziyasi ostida. Erkin foydalaning, o‘zgartiring va tarqating, litsenziya va NOTICE matnini saqlang.
