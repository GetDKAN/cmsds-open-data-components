import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ToggleBlock } from './index';

describe('ToggleBlock', () => {
  it('renders expanded by default', () => {
    render(
      <ToggleBlock title="2025">
        <p>Annual files</p>
      </ToggleBlock>
    );

    expect(screen.getByRole('button', { name: '2025' })).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Annual files')).toBeVisible();
  });

  it('starts closed when defaultClosed is true', () => {
    render(
      <ToggleBlock title="2025" defaultClosed>
        <p>Annual files</p>
      </ToggleBlock>
    );

    expect(screen.getByRole('button', { name: '2025' })).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByText('Annual files')).not.toBeVisible();
  });

  it('expands and collapses when clicked', async () => {
    const user = userEvent.setup();

    render(
      <ToggleBlock title="2025" defaultClosed>
        <p>Annual files</p>
      </ToggleBlock>
    );

    const button = screen.getByRole('button', { name: '2025' });

    await user.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Annual files')).toBeVisible();

    await user.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByText('Annual files')).not.toBeVisible();
  });

  it('calls the callback with the new expanded state', async () => {
    const user = userEvent.setup();
    const toggleCallback = jest.fn();

    render(
      <ToggleBlock title="2025" defaultClosed toggleCallback={toggleCallback}>
        <p>Annual files</p>
      </ToggleBlock>
    );

    await user.click(screen.getByRole('button', { name: '2025' }));

    expect(toggleCallback).toHaveBeenCalledTimes(1);
    expect(toggleCallback).toHaveBeenCalledWith(true);
  });

  it('renders solid up and down chevrons for expanded and collapsed states', async () => {
    const user = userEvent.setup();

    render(<ToggleBlock title="2025" />);

    const button = screen.getByRole('button', { name: '2025' });
    const expandedIcon = button.querySelector('svg');

    expect(expandedIcon).toHaveAttribute('viewBox', '0 0 448 512');
    expect(expandedIcon).toHaveAttribute('width', '20');
    expect(expandedIcon).toHaveAttribute('height', '20');
    expect(expandedIcon?.querySelector('path')).toHaveAttribute('transform', 'rotate(180 224 256)');

    await user.click(button);

    const collapsedIcon = button.querySelector('svg');
    expect(collapsedIcon).toHaveAttribute('viewBox', '0 0 448 512');
    expect(collapsedIcon).toHaveAttribute('width', '20');
    expect(collapsedIcon).toHaveAttribute('height', '20');
    expect(collapsedIcon?.querySelector('path')).not.toHaveAttribute('transform');
  });

  it('shows the correct icon for each state', async () => {
    const user = userEvent.setup();

    render(
      <ToggleBlock
        title="2025"
        expandedIcon={<span>Up icon</span>}
        collapsedIcon={<span>Down icon</span>}
      />
    );

    expect(screen.getByText('Up icon')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Up icon 2025' }));

    expect(screen.getByText('Down icon')).toBeInTheDocument();
    expect(screen.queryByText('Up icon')).not.toBeInTheDocument();
  });

  it('supports an accessible region when panelRole is region', () => {
    render(
      <ToggleBlock
        title="2025"
        toggleId="year-toggle"
        panelId="year-panel"
        panelRole="region"
      >
        <p>Annual files</p>
      </ToggleBlock>
    );

    expect(screen.getByRole('region', { name: '2025' })).toHaveAttribute('id', 'year-panel');
    expect(screen.getByRole('button', { name: '2025' })).toHaveAttribute('aria-controls', 'year-panel');
  });

  it('renders without a toggle button when allowToggle is false', () => {
    render(
      <ToggleBlock title="Section title" allowToggle={false}>
        <p>Section content</p>
      </ToggleBlock>
    );

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Section title' })).toBeInTheDocument();
    expect(screen.getByText('Section content')).toBeVisible();
  });
});
