import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useProto } from '../store/proto';
import { startMic } from './mic';

function setMediaDevices(value: unknown) {
  Object.defineProperty(navigator, 'mediaDevices', { value, configurable: true });
}

describe('mic', () => {
  beforeEach(() => {
    vi.stubGlobal('MediaRecorder', class {
      static isTypeSupported() {
        return true;
      }
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    setMediaDevices(undefined);
    useProto.setState({ micDenied: false, recordError: false });
  });

  it('ohne navigator.mediaDevices: unavailable', async () => {
    setMediaDevices(undefined);
    await expect(startMic()).rejects.toMatchObject({ name: 'unavailable' });
  });

  it('ohne MediaRecorder: unavailable', async () => {
    vi.stubGlobal('MediaRecorder', undefined);
    const getUserMedia = vi.fn();
    setMediaDevices({ getUserMedia });
    await expect(startMic()).rejects.toMatchObject({ name: 'unavailable' });
    expect(getUserMedia).not.toHaveBeenCalled();
  });

  it('NotAllowedError wird zu denied', async () => {
    const err = Object.assign(new Error('x'), { name: 'NotAllowedError' });
    setMediaDevices({ getUserMedia: vi.fn().mockRejectedValue(err) });
    await expect(startMic()).rejects.toMatchObject({ name: 'denied' });
  });

  it('anderer Fehler von getUserMedia wird zu unavailable', async () => {
    const err = Object.assign(new Error('x'), { name: 'NotFoundError' });
    setMediaDevices({ getUserMedia: vi.fn().mockRejectedValue(err) });
    await expect(startMic()).rejects.toMatchObject({ name: 'unavailable' });
  });

  it('proto.micDenied: denied ohne getUserMedia aufzurufen', async () => {
    const getUserMedia = vi.fn();
    setMediaDevices({ getUserMedia });
    useProto.setState({ micDenied: true });
    await expect(startMic()).rejects.toMatchObject({ name: 'denied' });
    expect(getUserMedia).not.toHaveBeenCalled();
  });
});
