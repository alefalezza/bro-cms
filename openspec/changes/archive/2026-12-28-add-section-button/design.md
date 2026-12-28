# Design

## Decisions

```mermaid
stateDiagram-v2
  Button --> Choice: Aggiungi una sezione
  Choice --> Button: Annulla
  Choice --> Button: type chosen, the new section opens
```

| Change | Keyboard focus |
| --- | --- |
| Choice opened | Menu "Tipo di sezione" |
| Cancelled | "Aggiungi una sezione" |
| Type chosen | Row of the new section, through `useMoveFocus` |

- Each area of the layout has its own button and choice.
- Alternative: closing the choice when it loses the focus. It could disappear while the User is only looking elsewhere, so there is a button "Annulla".
- Choosing a type adds the section at once, without a button "Aggiungi", which would cost everyone one more click. Known limit, accepted: in browsers where an arrow key changes a closed menu, it adds the first type. With the keyboard, the User opens the list first (Space or Alt+Down).
