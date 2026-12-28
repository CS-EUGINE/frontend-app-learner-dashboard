/* eslint-disable import/first, import/no-extraneous-dependencies */
// Real React and Paragon: setupTest stubs both, and this checks the button
// they draw against the CSS the app ships.
jest.unmock('react');
jest.unmock('@openedx/paragon');
jest.unmock('@openedx/paragon/icons');

import { execFileSync } from 'child_process';
import path from 'path';
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IntlProvider } from '@edx/frontend-platform/i18n';

import FaqSupportWidget from '.';

const SRC = path.resolve(__dirname, '../..');

// In a Node process of its own: under jsdom, sass takes itself to be in a
// browser and cannot read files. `~package/...` is webpack's import syntax.
const COMPILE = `
  const [, src, file] = process.argv;
  const path = require('path');
  const { pathToFileURL } = require('url');
  const sass = require('sass');
  const modules = path.resolve(src, '../node_modules');
  process.stdout.write(sass.compile(path.join(src, file), {
    logger: sass.Logger.silent,
    loadPaths: [src, modules],
    importers: [{
      findFileUrl: url => (url.startsWith('~') ? pathToFileURL(path.join(modules, url.slice(1))) : null),
    }],
  }).css);
`;
const compile = (file) => execFileSync(process.execPath, ['-e', COMPILE, SRC, file], {
  cwd: SRC, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024,
});

const parse = (css) => {
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);
  const rules = Array.from(style.sheet.cssRules).filter(rule => rule.selectorText);
  style.remove();
  return rules;
};

// [ids, classes + attributes + pseudo-classes, elements]. `:not()` counts as
// what is inside it.
const specificity = (selector) => {
  const flat = selector.replace(/:not\(([^)]*)\)/g, ' $1');
  const count = (pattern) => (flat.match(pattern) || []).length;
  return [
    count(/#[\w-]+/g),
    count(/\.[\w-]+|\[[^\]]*\]|(?<!:):(?!:)[\w-]+/g),
    count(/(^|[\s>+~])[a-z][\w-]*/gi),
  ];
};

const outranks = (a, b) => {
  const at = [0, 1, 2].find(i => a[i] !== b[i]);
  return at === undefined || a[at] > b[at];
};

// jsdom's getComputedStyle ignores specificity, which is what this bug is
// about, so the winner is worked out here. A tie goes to the later rule, as in
// a browser. Rules inside @media are not read.
const cascaded = (rules, element, property) => {
  let winner = { weight: [0, 0, 0], value: undefined };
  rules.forEach(rule => {
    const value = rule.style.getPropertyValue(property);
    if (!value) { return; }
    rule.selectorText.split(/,(?![^(]*\))/).map(s => s.trim()).forEach(selector => {
      let matches = false;
      try { matches = element.matches(selector); } catch (e) { /* not supported by jsdom */ }
      if (matches && outranks(specificity(selector), winner.weight)) {
        winner = { weight: specificity(selector), value };
      }
    });
  });
  return winner.value;
};

describe('FaqSupportWidget', () => {
  let rules;

  beforeAll(() => {
    // The app's CSS last: the launcher must not depend on winning a tie, since
    // the order of the two differs between the dev server and a build.
    rules = parse(`${compile('containers/FaqSupportWidget/index.scss')}\n${compile('App.scss')}`);
  });

  beforeEach(() => {
    render(<IntlProvider locale="en"><FaqSupportWidget /></IntlProvider>);
  });

  const launcher = () => screen.getByText('Need help?');
  const expectInCorner = () => expect(cascaded(rules, launcher(), 'position')).toBe('fixed');
  const openHelp = async () => {
    userEvent.click(launcher());
    return screen.findByRole('dialog');
  };
  const expectClosed = () => waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

  it('reads the rule that used to move the button', () => {
    // Guards the test itself: Paragon still sets this on a focused button, so
    // a plain one does move. If this fails, the checks below prove nothing.
    const plain = document.createElement('button');
    plain.className = 'btn btn-primary';
    document.body.appendChild(plain);
    plain.focus();
    expect(cascaded(rules, plain, 'position')).toBe('relative');
    plain.remove();
  });

  it('is fixed in the corner at rest', () => {
    expect(launcher()).not.toHaveFocus();
    expectInCorner();
  });

  it('is round, like its focus ring', () => {
    expect(cascaded(rules, launcher(), 'border-radius')).toBe('999px');
    launcher().focus();
    expect(cascaded(rules, launcher(), 'border-radius')).toBe('999px');
  });

  it('stays there when reached with the keyboard', () => {
    userEvent.tab();
    expect(launcher()).toHaveFocus();
    expectInCorner();
  });

  it('stays there when it is disabled', () => {
    launcher().disabled = true;
    expectInCorner();
  });

  it('stays there after the help window is closed with the close button', async () => {
    await openHelp();
    userEvent.click(screen.getByRole('button', { name: 'Close' }));
    await expectClosed();
    launcher().focus();
    expectInCorner();
  });

  it('stays there after the help window is closed with Escape', async () => {
    await openHelp();
    userEvent.keyboard('{esc}');
    await expectClosed();
    launcher().focus();
    expectInCorner();
  });

  it('still answers a question', async () => {
    await openHelp();
    userEvent.type(screen.getByLabelText('Ask a frequently asked question'), 'I forgot my password{enter}');
    expect(await screen.findByRole('heading', { name: /forgot my password/i }, { timeout: 2000 })).toBeInTheDocument();
  });
});
