import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { DatasetSearchFacets } from './index';

const testFacets = [
  { type: 'theme', name: 'facet-1', total: '2' },
  { type: 'theme', name: 'facet-2', total: '3' },
];

describe('<DatasetSearchFacets />', () => {
  test('Renders correctly', () => {
    render(<DatasetSearchFacets title="Facets" facets={testFacets} onclickFunction={() => ({})} />);
    expect(screen.getByLabelText('facet-1 (2)')).toBeInTheDocument();
    expect(screen.getByLabelText('facet-2 (3)')).toBeInTheDocument();
    expect(screen.getAllByRole('checkbox')).toHaveLength(2);
  });
  test('Checkbox fires onclickFunction', () => {
    const handleClick = jest.fn();
    render(
      <DatasetSearchFacets title="Facets" facets={testFacets} onClickFunction={handleClick} />
    );
    fireEvent.click(screen.getByRole('checkbox', { name: 'facet-1 (2)' }));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });
  test('Checkbox is checked if in selectedFacets array', () => {
    const handleClick = jest.fn();
    render(
      <DatasetSearchFacets
        title="Facets"
        facets={testFacets}
        onClickFunction={handleClick}
        selectedFacets={['facet-1']}
      />
    );
    expect(
      screen.getByRole('checkbox', { name: 'facet-1 (2)', checked: true })
    ).toBeInTheDocument();
  });
  test('Checkbox is checked when selectedFacets differs only in case', () => {
    const handleClick = jest.fn();
    render(
      <DatasetSearchFacets
        title="Facets"
        facets={testFacets}
        onClickFunction={handleClick}
        selectedFacets={['FACET-1']}
      />
    );
    expect(
      screen.getByRole('checkbox', { name: 'facet-1 (2)', checked: true })
    ).toBeInTheDocument();
  });
  test('Zero-total facet is retained when selected with a different case', () => {
    const handleClick = jest.fn();
    const zeroTotalFacets = [...testFacets, { type: 'theme', name: 'facet-3', total: '0' }];
    render(
      <DatasetSearchFacets
        title="Facets"
        facets={zeroTotalFacets}
        onClickFunction={handleClick}
        selectedFacets={['FACET-3']}
      />
    );
    expect(
      screen.getByRole('checkbox', { name: 'facet-3 (0)', checked: true })
    ).toBeInTheDocument();
  });
  test('Accordion svgs are hidden', () => {
    const handleClick = jest.fn();
    render(
      <DatasetSearchFacets title="Facets" facets={testFacets} onClickFunction={handleClick} />
    );
    expect(screen.queryByTitle('Close')).toBe(null);
    expect(screen.queryByRole('img')).toBe(null);
    fireEvent.click(screen.getByRole('button', { name: 'Facets' }));
    expect(screen.queryByTitle('Open')).toBe(null);
    expect(screen.queryByRole('img')).toBe(null);
  });

});
