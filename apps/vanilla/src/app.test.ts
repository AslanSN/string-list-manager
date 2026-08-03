import userEvent from '@testing-library/user-event';

// eslint-disable-next-line no-restricted-imports -- shared behaviour spec, not a package
import { describeUiBehavior } from '../../../tests/ui-behavior';
// The integration tests exercise the real page: the same index.html served
// to the browser is mounted into jsdom and wired up with initApp.
import html from '../index.html?raw';

import { initApp } from './app';

describeUiBehavior('vanilla app', () => {
  const page = new DOMParser().parseFromString(html, 'text/html');
  document.body.innerHTML = page.body.innerHTML;
  initApp(document);
  return userEvent.setup();
});
