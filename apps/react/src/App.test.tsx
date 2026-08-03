import { cleanup, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

// eslint-disable-next-line no-restricted-imports -- shared behaviour spec, not a package
import { describeUiBehavior } from '../../../tests/ui-behavior';

import { App } from './App';

describeUiBehavior(
  'react app',
  () => {
    render(<App />);
    return userEvent.setup();
  },
  cleanup,
);
