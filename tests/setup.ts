import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';
import { ME } from '@/data/mockData';
import { setMe } from '@/lib/me';

// jsdom n'implémente ni showModal/close de <dialog>, ni URL.createObjectURL.
URL.createObjectURL = (blob: Blob) => `blob:test/${blob.size}`;
HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
  this.setAttribute('open', '');
};
HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
  this.removeAttribute('open');
};

// Les données de test sont écrites autour de cette date.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-22T10:00:00') });
  setMe(ME);
});

afterEach(cleanup);
