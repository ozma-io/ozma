# AGENTS.md — Правила работы с ozma

Инструкции для AI-агентов (Claude Code и др.) по работе с этим репозиторием.

---

## Стек

- **Vue 3** и **Vite**, TypeScript и vue-facing-decorator для классовых компонентов
- **Reka UI** для диалогов, уведомлений и подсказок. Общие элементы управления и компоненты адаптивной сетки находятся в `src/components/ui/`.
- **Tailwind CSS** для утилит с префиксом `oz:`. Preflight отключён, темы используют существующие SCSS и CSS-переменные.
- **SCSS** с BEM-подобными именами, `:deep(...)` для селекторов внутри дочерних компонентов
- **OzmaDB (FunDB)** — бэкенд: данные и метаданные в одном месте, запросы на FunQL
- **Keycloak** — авторизация (realm `ozma`)
- **Caddy** — реверс-прокси: `/api/*` → ozmadb, `/auth/*` → keycloak, остальное → SPA

---

## Локальная разработка и деплой

`yarn serve` запускает Vite. `CONFIG` выбирает файл из `config/`, `OUTDIR` задаёт выходной каталог сборки, `ANALYZE=1 yarn build` формирует отчёт о чанках. Типы проверяет `yarn typecheck`.

### Сборка и деплой UI (быстрый путь)

```bash
yarn build
./local_rebuild_and_publish.sh --only_ui --no_rebuild
```

`--no_rebuild` копирует локальный `dist/` в уже запущенный контейнер вместо пересборки образа — намного быстрее.

### Полная пересборка UI-образа

```bash
./local_rebuild_and_publish.sh --only_ui
```

### Пересборка ozmadb из исходников

```bash
./local_rebuild_and_publish.sh --only_db
```

Исходники ozmadb: `/Users/vientooscuro/SyncFolder/ozmadb`

Переменная `OZMADB_LOCAL_DIR` задаёт путь (по умолчанию `/Users/vientooscuro/SyncFolder/ozmadb`).

### Полная пересборка всего

```bash
./local_rebuild_and_publish.sh
```

### Порты

- UI + API: `http://localhost:9080`
- HTTPS: `https://localhost:9443`

---

## MCP-серверы

Два MCP-сервера для OzmaDB:

| Имя          | Назначение                        |
|--------------|-----------------------------------|
| `ozma`       | Production                        |
| `Ozma-Local` | Локальный Docker-инстанс          |

**Всегда использовать `Ozma-Local` для разработки и тестирования.** Production (`ozma`) не трогать без явного указания пользователя.

---

## Работа с FunQL / user views

### safe_update_view_query

При использовании `safe_update_view_query` в режиме `from_text`/`to_text`:

- Точное совпадение пробелов и переносов строк обязательно — любое отличие даёт "No occurrences"
- При ошибке использовать `new_query` (полная перезапись)
- Всегда указывать `validate_before_commit: true`

### validate_funql

Инструмент использует POST `/views/anonymous/info` с телом `{"Query": "..."}` — не GET. Это уже исправлено в сервере OzmaMCP.

### Атрибуты колонок для форм

| Атрибут | Тип | Описание |
|---|---|---|
| `form_block` | int | Номер блока (0-based, по `@block_sizes`) |
| `form_sub_block` | int | Номер под-блока внутри блока |
| `save_confirm` | `true` или объект | Спросить подтверждение перед сохранением, если поле меняли |

### allow_signed_grouped_number

Атрибут включает ввод и вставку чисел с разделением тысяч пробелами в полях
`int` и `decimal`. Задаётся для представления
(`@allow_signed_grouped_number = true`), колонки или ячейки
(`amount @{ allow_signed_grouped_number = true }`).
Более конкретное значение `false` отключает наследуемый флаг.

Например, `+1 250` сохраняется как число `1250`. Для дробной части
используется точка, например `-1 250.50`. Флаг управляет разбором ввода.

### save_confirm

Формат тот же, что у `confirm` в кнопках: `true` либо
`{title, message, okTitle, okVariant, cancelTitle, cancelVariant}`.

```sql
mark_code @{
    save_confirm = {
        title: 'Подтвердите отправку чека',
        message: 'Будет пробит фискальный чек, код выйдет из оборота. Продолжить?',
        okTitle: 'Пробить чек',
        okVariant: 'danger'
    }
}
```

Поведение: изменение такого поля не отправляется сразу — пока подтверждение не получено,
автосохранение блокируется (иначе диалог всплыл бы сам через несколько секунд после ввода).
Диалог показывается один раз перед отправкой транзакции; при отказе изменения остаются
в форме несохранёнными. Если за одно сохранение изменено несколько таких полей,
показывается одно окно со списком сообщений.

Проверяется тестом `e2e/save-confirm.spec.js` (нужен `E2E_SAVE_CONFIRM_URL`).

### Атрибуты таблицы

| Атрибут | Тип | Описание |
|---|---|---|
| `caption_lines_number` | int | Общий предел строк заголовка для всех колонок таблицы. View-атрибут. |
| `caption_lines` | int | То же самое для отдельной колонки, перекрывает общий `caption_lines_number`. |
| `status_dot` | bool | Чип с точкой для непустого статуса в темах Editorial. Можно задать на уровне представления, строки, колонки или ячейки. `false` отключает чип для автоматически распознанных статусов. |
| `number_sign` | `'except_zero'` | Показывает знак у ненулевых чисел. `number_format` задаёт локаль, а `option_variant` – цвет: например, `case when value > 0 then 'outline-success' when value < 0 then 'outline-danger' else null end`. |
| `column_fit_content` | bool | Расширяет столбец до самого длинного однострочного значения среди загруженных строк. Значения с явными переносами сохраняют обычные правила отображения. Задаётся на столбце или для всего представления. |

Ссылка с `target: 'root', replace: true` заменяет представление в текущей странице
или модальном окне и сохраняет предыдущую историю навигации.

Значения одинаковые: `1` (по умолчанию) – прежнее поведение: одна строка, дальше многоточие;
`0` – сколько угодно строк; `N` – не больше N строк, дальше многоточие. При значении, отличном
от `1`, высота шапки перестаёт быть фиксированной и растёт под содержимое (`min-height` прежний),
у заголовка появляются вертикальные отступы.

```sql
SELECT
    @type = 'table',
    @caption_lines_number = 2,
    id @{ caption = 'Идентификатор', caption_lines = 1 },
    ...
```

### Вопрос «да/нет» в ответе действия

Действие может вернуть вопрос вместо ссылки. После ответа выполняется ссылка
`yes` или `no`, закрытие окна считается ответом «нет». Ссылки – любого вида,
в том числе ещё одно действие. Формат `question` тот же, что у `confirm`.

```js
return {
    question: { title: 'Лист ожидания', message: 'Создать лист ожидания?' },
    yes: { action: { schema: 'crm', name: 'create_wait_list' }, args: { id } },
    no: { ref: { schema: 'crm', name: 'class_form' }, args: { id }, target: 'root' },
};
```

С `@post_create_link = { action: { schema: 'crm', name: 'offer_wait_list' } }` так можно спросить сразу после
создания записи: `id` новой записи подставится в аргументы действия.

### Попап с данными и выбором в ответе действия

Действие может вернуть `popup`: окно с данными и вариантами. Клик по варианту закрывает окно и
выполняет его `link` (любая ссылка, обычно ещё одно действие), закрытие окна ничего не делает.
Обязателен только `title`; вариант без `label` или `link` отбрасывается, секция без вариантов тоже.
`empty` показывается, когда вариантов нет. Разбор – `src/popup.ts`, окно – `PopupWindow.vue`.

```js
return {
  popup: {
    title: 'Перенести собеседование',
    subtitle: 'Иванов Иван',
    fields: [{ label: 'Сейчас', value: 'чт, 24 декабря в 18:30' }],
    sections: [{
      title: 'пт, 25 декабря',
      items: [{ label: '18:00', hint: 'Петрова', variant: 'outline-primary',
                link: { action: { schema: 'crm', name: 'interview_reschedule' }, args: { id, slot } } }],
    }],
    empty: 'Свободных слотов нет',
    buttons: [{ label: 'Снять со слота', variant: 'outline-danger', link: { ... } }],
  },
};
```

`variant` – вариант кнопки (`primary`, `outline-danger` и т.д.): у вариантов в секциях по умолчанию
`outline-primary`, у кнопок внизу – `secondary`.

### Атрибуты таблицы

| Атрибут | Тип | Описание |
|---|---|---|
| `caption_lines_number` | int | Общий предел строк заголовка для всех колонок таблицы. View-атрибут. |
| `caption_lines` | int | То же самое для отдельной колонки, перекрывает общий `caption_lines_number`. |

Значения одинаковые: `1` (по умолчанию) – прежнее поведение: одна строка, дальше многоточие;
`0` – сколько угодно строк; `N` – не больше N строк, дальше многоточие. При значении, отличном
от `1`, высота шапки перестаёт быть фиксированной и растёт под содержимое (`min-height` прежний),
у заголовка появляются вертикальные отступы.

```sql
SELECT
    @type = 'table',
    @caption_lines_number = 2,
    id @{ caption = 'Идентификатор', caption_lines = 1 },
    ...
```

### View-атрибуты для форм

| Атрибут | Формат | Описание |
|---|---|---|
| `@block_sizes` | `array[int]` | Ширина каждого блока (из 12) |
| `@sub_block_titles` | `{"blockIdx": {"subBlockIdx": "Title"}}` | Заголовки под-блоков |
| `@sub_block_colors` | `{"blockIdx": {"subBlockIdx": "rgba(...)"}}` | Цвет фона под-блока |
| `@form_sub_block_shortcuts` | `{"blockIdx": {"subBlockIdx": [targetBlockIdx, ...]}}` | Ссылки из под-блока к другим блокам формы. Название берётся из первого видимого поля целевого блока. |
| `@form_sub_block_pair` | `{"blockIdx": [firstSubBlockIdx, secondSubBlockIdx]}` | Два соседних видимых под-блока рядом в широкой Editorial-форме; на узком экране располагаются вертикально. |

Пример:
```sql
@sub_block_colors = {
    "1": {
        "0": 'rgba(99, 102, 241, 0.12)',
        "1": 'rgba(20, 184, 166, 0.12)'
    }
}
```

---

## Архитектура форм

### Типы GridElement

```
IGridInput          — одно поле
IGridSection        — плоский список полей (нет form_sub_block)
IGridSectionWithSubBlocks — сгруппированные под-блоки
```

### IGridSubBlock

```typescript
{
  title?: string      // из @sub_block_titles
  color?: string      // из @sub_block_colors → CSS --sub-block-color
  hasCard: boolean    // true если form_sub_block >= 0
  content: GridElement[]
}
```

### Классы CSS

| Класс | Назначение |
|---|---|
| `.first_level_grid_block` | Основной блок формы (с фоном) |
| `.first_level_grid_block.has-sub-blocks` | Блок с под-блоками (прозрачный) |
| `.form_sub_block` | Карточка под-блока |
| `.form_sub_block--unstyled` | Под-блок без стилизации (настройка выключена) |
| `.form_inline_block` | Элементы без form_sub_block внутри секции с под-блоками |

### Под-блоки форм

Под-блоки (`form_sub_block`) включены во всех темах. Прежняя user setting
`form_sub_blocks` больше не читается, переключателя в меню профиля нет.

---

## CSS / темы

- Bootstrap удалён, не возвращать. Для общих элементов используйте `Ui*`, для диалогов, уведомлений и подсказок – API из `src/components/ui/overlays/`.
- Используйте токены текущей темы и утилиты Tailwind с префиксом `oz:`. Брейкпоинты сетки 576, 768, 992 и 1200 px определены в `src/styles/grid.scss`.
- Имена вариантов `primary`, `outline-*` и остальные значения из `themeVariants` входят в контракт с OzmaDB.

### Структура тем

- `data-theme-style` на `<html>` — стиль темы (`dark-glass`, `light-glass`, пусто)
- `data-theme` на `<html>` — цветовая схема
- Глобальные стили: `src/styles/style.scss`
- Scoped стили в компонентах имеют **более высокий приоритет** — переопределять через `::v-deep` или добавлять в scoped блок напрямую

### Glass-темы: CSS-токены

```scss
/* Общие */
--sub-block-bg       // фон под-блока
--sub-block-border   // рамка под-блока
--glass-bg           // основной glass-фон
--glass-border       // glass-рамка
--glass-blur         // blur (40px)

/* Секции */
--section-bg
--section-border

/* Радиусы */
--radius-panel: 1.5rem
--radius-section: 1.5rem
--radius-input: 0.75rem
```

### Правило приоритета

Scoped SCSS в компонентах перебивает глобальный `style.scss`. Если нужно переопределить из глобального — использовать `!important` или специфичный селектор вида `#app[data-theme-style='dark-glass'] .class`.

### Слои поверх страницы (поповеры и модалки)

Поповеры (`OzmaPopper`) переносятся в `<body>`, контейнеры модалок (`.vm--container`)
рендерятся внутри `#app`. Порядок между ними задаёт общая лестница z-index —
`src/components/modal/overlayLayers.ts`: кто открылся последним, тот сверху.

Из-за этого **на `#app` нельзя создавать stacking context** (`isolation`,
`transform`, `filter`, `z-index` с позиционированием и т.п.): тогда любая модалка
внутри `#app` уходит под поповеры из `<body>`, и никакой z-index это не исправит.
Именно так на мобильном список выбора открывался под попапом фильтров.

Декоративные слои тем, которым раньше нужен был `isolation` (шары `::before` /
`::after` с `z-index: -1`), должны быть фоновыми слоями `background` на `#app`.

---

## Lint

Перед коммитом (или после изменений в `.vue`/`.ts` файлах):

```bash
yarn lint --no-fix --max-warnings 0 src/path/to/File.vue
```

CI запускает `yarn lint --no-fix --max-warnings 0` — предупреждения тоже ломают сборку.

Частые ошибки:
- `no-undef-init` — не писать `let x: T | undefined = undefined`, только `let x: T | undefined`
- `unused-imports/no-unused-imports-ts` — удалять неиспользуемые импорты

---

## Keycloak

- Realm: `ozma`
- Конфиг: `docker/keycloak-realm.json`
- Клиент `ozmadb` должен быть confidential с `directAccessGrantsEnabled: true`

### Тема страниц входа

- Тема `ozma` лежит в `docker/keycloak-themes/ozma/login/` и копируется в образ (`/opt/keycloak/themes`)
- Наследует штатную `base`: свои только layout (`template.ftl`) и стили (`resources/css/login.css`), все страницы (вход, восстановление пароля, регистрация, OTP, ошибки) берутся из Keycloak. Имена классов задаются в `theme.properties`
- `template.ftl` сделан из `theme/base/login/template.ftl` Keycloak 26.8 — при обновлении Keycloak сверять блок `<head>` с новой версией
- Тема включается полем `loginTheme` в `docker/keycloak-realm.json`. `--import-realm` не трогает уже существующий realm: на работающем инстансе тему надо выбрать вручную (Realm settings → Themes → Login theme)
- Название в шапке и в заголовке вкладки: `KEYCLOAK_BRAND_NAME` (по умолчанию `Ozma`). Читается при каждом старте Keycloak, в realm не хранится
- Языки страниц входа: `KEYCLOAK_LOCALES` (через запятую, по умолчанию `en,ru`) и `KEYCLOAK_DEFAULT_LOCALE`. Как и `loginTheme`, применяются только при первом создании realm
- Если в compose поверх `/opt/keycloak/themes` смонтирована папка, тема из образа будет скрыта

При сбросе Keycloak (удаление volume) нужно пересоздать пользователя:
```bash
docker compose exec keycloak /opt/keycloak/bin/kcadm.sh config credentials \
  --server http://localhost:8080/auth --realm master \
  --user admin --password $ADMIN_PASSWORD

docker compose exec keycloak /opt/keycloak/bin/kcadm.sh create users \
  -r ozma -s username=... -s email=... -s enabled=true

docker compose exec keycloak /opt/keycloak/bin/kcadm.sh set-password \
  -r ozma --username ... --new-password ...
```

---

## Git

- Основная ветка: `master`
- Рабочие ветки именовать по фиче: `form-design`, `table-design` и т.д.
- Перед слиянием в master — `git merge --no-ff`
- Co-author в коммитах: никогда не писать ничего
