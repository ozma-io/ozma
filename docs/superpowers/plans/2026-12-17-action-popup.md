# Попап с данными в ответе действия

Действие может вернуть `popup`: окно с данными и выбором. Клик по варианту закрывает окно
и выполняет его ссылку (действие, представление, href). Закрытие окна ничего не делает.
OzmaDB не меняется: результат действия и так приходит во фронт как JSON.

## Формат

```js
return {
  popup: {
    title: 'Перенести запись',
    subtitle: 'Иванов Иван',                       // необязательно
    fields: [{ label: 'Сейчас', value: 'чт, 24.12 в 18:30' }],
    sections: [{
      title: 'пт, 25 декабря',
      items: [{ label: '18:00', hint: 'Иванова', variant: 'outline-primary',
                link: { action: { schema: 'crm', name: 'x' }, args: { id: 1 } } }],
    }],
    empty: 'Свободных слотов нет',                 // когда во всех секциях пусто
    buttons: [{ label: 'Отмена записи', variant: 'outline-danger', link: { ... } }],
  },
}
```

## Задачи

1. `src/popup.ts` – чистый разбор `popup` в `IPopup` (ссылки разбирает переданная функция).
   Тест `test/popup.test.mjs`: поля, секции без вариантов отбрасываются, пустой попап – `null`.
2. `services.ts` – очередь попапов `openPopup(popup) → Promise<Link | null>`.
3. `PopupWindow.vue` на `DialogWindow` без футера; рендер в `AppOverlays.vue`. Стили – переменные темы.
4. `links.ts` – тип `IPopupLink`, разбор в `attrToLink`, обработчик в `linkHandler`.
5. `AGENTS.md` – раздел про формат.
6. `yarn typecheck`, `yarn lint`, тесты, проверка в браузере на локальном Ozma, выкладка UI на прод.

## Кнопка «Перенести» (crm, прод)

- `crm.interview_reschedule_options {id}` – попап: человек, текущее время, свободные будущие
  слоты того же направления по дням; вариант вызывает `crm.interview_reschedule {id, slot}`.
- `crm.interview_reschedule` – ставит `interview_slot`; блок, время и проверку дублей делает
  `interview_decision_stamp`, письмо о переносе – `interview_booking_notify`.
- В `crm.interview_block_slots` колонка «Слот (перенос: выбрать другой)» заменяется кнопкой «Перенести»
  у записанных и не пришедших.
