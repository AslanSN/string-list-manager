# Challenge requirements

Source: original Logitravel front-end challenge statement (PDF, kept out of the
repository because it contains a recruiter's personal email address). The design
reference is an Adobe XD share; captures of both artboards are stored at
[`docs/design/design-reference.png`](design/design-reference.png) (main screen) and
[`docs/design/design-reference-dialog.png`](design/design-reference-dialog.png)
(add-item dialog).

> Se requiere maquetar (html y estilos) y desarrollar (javascript) una
> aplicación para gestionar una lista de cadenas de texto.

## Functional specification

The UI must have, at least:

1. A container where text strings are added or removed.
2. A text input where the user can type the text to add to the list.
3. A button to add new entries.
4. A button to delete entries from the list.

The application must:

- **Add text entries.** Allow the user to type and add the entry to a list.
  Empty entries cannot be added.
- **Delete an item from the list.** List items must be user-selectable. Items
  cannot be deleted without having selected one or more of them first.
  - Selecting multiple items to delete them at once is _not required, but will
    be taken into account_.
  - It is _desirable, but not required_, that the user can delete an item by
    double-clicking on it.
- It is _desirable, but not required_, to allow the user to **undo** at least
  the last change made. An undo button must be included for this.

## Technical specification

It is desirable to deliver one implementation in **Vanilla JS** and another one
using **React**. If Vanilla JS proves difficult, delivering only the React one
is acceptable.

## Requirement classification used across this repo

| Kind               | Requirement                                                 |
| ------------------ | ----------------------------------------------------------- |
| Mandatory          | Container, input, add button, delete button                 |
| Mandatory          | Reject empty entries                                        |
| Mandatory          | Items selectable; no deletion without selection             |
| Desirable (stated) | Multi-select + multi-delete                                 |
| Desirable (stated) | Double-click to delete an item                              |
| Desirable (stated) | Undo last change, with a dedicated button                   |
| Desirable (stated) | Both Vanilla JS and React implementations                   |
| Our addition       | Full keyboard operability & screen-reader support           |
| Our addition       | Automated test suite (unit / integration / E2E + a11y gate) |
