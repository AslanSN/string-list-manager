import { cleanup, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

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
