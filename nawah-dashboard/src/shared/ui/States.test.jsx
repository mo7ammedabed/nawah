import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { PageError, PageLoading, PageNotice } from './States.jsx';

describe('async state views', () => {
  it('PageError shows the detail + machine code and fires onRetry', () => {
    const onRetry = vi.fn();
    render(<PageError error={{ detail: 'تعذّر تحميل البيانات', code: 'not_found' }} onRetry={onRetry} />);
    expect(screen.getByText('تعذّر تحميل البيانات')).toBeInTheDocument();
    expect(screen.getByText('not_found')).toBeInTheDocument();
    fireEvent.click(screen.getByText(/إعادة المحاولة/));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('PageLoading renders its label', () => {
    render(<PageLoading label="جارٍ التحميل الآن" />);
    expect(screen.getByText('جارٍ التحميل الآن')).toBeInTheDocument();
  });

  it('PageNotice renders title + sub + action', () => {
    const onAction = vi.fn();
    render(<PageNotice title="سجّل الدخول" sub="مطلوب جلسة" action="دخول" onAction={onAction} />);
    expect(screen.getByText('سجّل الدخول')).toBeInTheDocument();
    fireEvent.click(screen.getByText('دخول'));
    expect(onAction).toHaveBeenCalled();
  });
});
