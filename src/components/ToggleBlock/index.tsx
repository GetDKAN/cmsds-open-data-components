import React, { useState } from 'react';
import ChevronRightIcon from '../../assets/icons/chevronright';
import './ToggleBlock.scss';

type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

type ToggleBlockProps = {
  customId?: string;
  toggleId?: string;
  panelId?: string;
  className?: string;
  title?: React.ReactNode;
  children?: React.ReactNode;
  headingClasses?: string;
  headingLevel?: HeadingLevel;
  innerClasses?: string;
  allowToggle?: boolean;
  defaultClosed?: boolean;
  toggleCallback?: (show: boolean) => void;
  additionalBlockHeadingMarkup?: React.ReactNode;
  expandedIcon?: React.ReactNode;
  collapsedIcon?: React.ReactNode;
  panelRole?: 'region';
};

const ToggleBlock = ({
  customId,
  toggleId,
  panelId,
  className = 'toggle-block',
  title,
  children,
  headingClasses = 'toggle-block-title ds-text-heading--2xl',
  headingLevel = 2,
  innerClasses = 'toggle-block-inner',
  allowToggle = true,
  defaultClosed = false,
  toggleCallback,
  additionalBlockHeadingMarkup,
  expandedIcon,
  collapsedIcon,
  panelRole,
}: ToggleBlockProps) => {
  const [show, setShow] = useState(!defaultClosed);
  const Heading = `h${headingLevel}` as const;

  const handleToggle = () => {
    const nextShow = !show;
    setShow(nextShow);
    toggleCallback?.(nextShow);
  };

  const containerClassName = [
    'toggle-block-container',
    className,
  ].filter(Boolean).join(' ');

  const panelClassName = [
    'toggle-block-panel',
    innerClasses,
    show ? 'open' : 'closed',
  ].filter(Boolean).join(' ');

  return (
    <div id={customId} className={containerClassName}>
      <Heading className={allowToggle ? headingClasses : undefined}>
        {allowToggle ? (
          <button
            id={toggleId}
            type="button"
            onClick={handleToggle}
            aria-expanded={show}
            aria-controls={panelId}
          >
            {show
              ? expandedIcon ?? <ChevronRightIcon className="toggle-block-default-icon toggle-block-default-icon--expanded" />
              : collapsedIcon ?? <ChevronRightIcon className="toggle-block-default-icon toggle-block-default-icon--collapsed" />}
            {title}
          </button>
        ) : title}
      </Heading>

      {additionalBlockHeadingMarkup}

      <div
        id={panelId}
        className={panelClassName}
        role={panelRole}
        aria-labelledby={panelRole === 'region' ? toggleId : undefined}
        hidden={!show}
      >
        {children}
      </div>
    </div>
  );
};

export default ToggleBlock;
