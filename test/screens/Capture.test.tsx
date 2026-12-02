import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { ApiError } from '../../src/client/api/types';
import { CaptureScreen } from '../../src/screens/Capture/CaptureScreen';
import { both, hand } from '../support/builders';
import { participant } from '../support/fakes';
import { fakeServices, renderWith } from '../support/render';

async function setup(target = '3') {
  const services = fakeServices();
  services.api.participants = [participant(1)];
  renderWith(services, <CaptureScreen participantId="p-1" />);
  await screen.findByText('Participante HC-0001');
  fireEvent.change(screen.getByLabelText('Frames por captura'), { target: { value: target } });
  return services;
}

const connect = (services: Awaited<ReturnType<typeof setup>>) =>
  act(() => services.sensor.status('connected'));
const space = () => fireEvent.keyDown(window, { code: 'Space' });
const frame = (services: Awaited<ReturnType<typeof setup>>, t: number) =>
  act(() => services.sensor.frame(both(t)));

describe('CaptureScreen', () => {
  it('shows the participant by study id and the sensor state', async () => {
    const services = await setup();

    expect(screen.getByText('Conectando ao Leap Motion…')).toBeInTheDocument();
    connect(services);
    expect(screen.getByText('Leap Motion conectado')).toBeInTheDocument();
  });

  it('says when the participant does not exist', async () => {
    const services = fakeServices();
    renderWith(services, <CaptureScreen participantId="ghost" />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Participante não encontrado.');
  });

  it('cannot start without the sensor, and says why', async () => {
    await setup();

    const start = screen.getByRole('button', { name: 'Iniciar (Espaço)' });

    expect(start).toHaveAttribute('aria-disabled', 'true');
    expect(start).toHaveAccessibleDescription('Conecte o Leap Motion para iniciar.');
    space();
    expect(screen.queryByText(/Capturando:/)).not.toBeInTheDocument();
  });

  it('cannot start with fewer than 2 frames', async () => {
    const services = await setup('1');
    connect(services);

    expect(screen.getByRole('button', { name: 'Iniciar (Espaço)' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(screen.getAllByText('Informe pelo menos 2 frames.').length).toBeGreaterThan(0);
  });

  it('Space starts, frames count up, and the finished capture is sent once with its frames', async () => {
    const services = await setup('3');
    connect(services);

    space();
    frame(services, 10);
    expect(screen.getByRole('status', { name: '' })).toBeDefined();
    expect(screen.getAllByText('Capturando: 1 de 3').length).toBeGreaterThan(0);
    frame(services, 20);
    frame(services, 30);

    expect(await screen.findByText('Captura enviada e gravada.')).toBeInTheDocument();
    expect(services.api.captureCalls).toHaveLength(1);
    const call = services.api.captureCalls[0];
    expect(call?.captureId).toBe('capture-id-1');
    expect(call?.participantId).toBe('p-1');
    expect(call?.frames.map((f) => f.timeUs)).toEqual([10, 20, 30]);
    expect(call?.startedAt).toEqual(new Date(Date.UTC(2026, 11, 2, 10, 0, 1)));
  });

  it('Space again stops and discards', async () => {
    const services = await setup('5');
    connect(services);
    space();
    frame(services, 10);

    space();

    expect(screen.queryByText(/Capturando:/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Iniciar (Espaço)' })).toBeInTheDocument();
    expect(services.api.captureCalls).toHaveLength(0);
  });

  it('Space in the length field starts the capture: a number field has no use for it', async () => {
    const services = await setup('5');
    connect(services);

    fireEvent.keyDown(screen.getByLabelText('Frames por captura'), { code: 'Space' });

    expect(screen.getAllByText('Capturando: 0 de 5').length).toBeGreaterThan(0);
  });

  it('Space on a focused button is left to the button, so it does not toggle twice', async () => {
    const services = await setup('5');
    connect(services);

    fireEvent.keyDown(screen.getByRole('button', { name: 'Iniciar (Espaço)' }), { code: 'Space' });

    expect(screen.queryByText(/Capturando:/)).not.toBeInTheDocument();
  });

  it('starts over, and says how many times, when a hand is lost', async () => {
    const services = await setup('5');
    connect(services);
    space();
    frame(services, 10);
    frame(services, 20);

    act(() => services.sensor.frame({ timeUs: 30, hands: [hand('right', 30)] }));

    expect(screen.getByText('O rastreamento foi perdido 1 vez.')).toBeInTheDocument();
    expect(screen.getAllByText('Capturando: 0 de 5').length).toBeGreaterThan(0);
  });

  it('keeps the frames after a failed send and resends the SAME id (a retry never duplicates)', async () => {
    const services = await setup('2');
    let attempts = 0;
    services.api.onRecord = () => {
      if (++attempts === 1) throw new ApiError(0, 'network');
      return { alreadyRecorded: false };
    };
    connect(services);
    space();
    frame(services, 10);
    frame(services, 20);

    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível enviar.');
    expect(screen.getByRole('button', { name: 'Nova captura' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByText('Captura enviada e gravada.')).toBeInTheDocument();
    expect(services.api.captureCalls.map((c) => c.captureId)).toEqual([
      'capture-id-1',
      'capture-id-1',
    ]);
    expect(services.api.captureCalls[1]?.frames).toEqual(services.api.captureCalls[0]?.frames);
  });

  it('tells a capture that had already been stored', async () => {
    const services = await setup('2');
    services.api.onRecord = () => ({ alreadyRecorded: true });
    connect(services);
    space();
    frame(services, 10);
    frame(services, 20);

    expect(await screen.findByText('Esta captura já tinha sido enviada.')).toBeInTheDocument();
  });

  it('a conflict offers no retry', async () => {
    const services = await setup('2');
    services.api.onRecord = () => {
      throw new ApiError(409, 'capture-conflict');
    };
    connect(services);
    space();
    frame(services, 10);
    frame(services, 20);

    expect(
      await screen.findByText('Este identificador já guarda outra captura.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Tentar de novo' })).not.toBeInTheDocument();
  });

  it('a new capture gets a new id', async () => {
    const services = await setup('2');
    connect(services);
    space();
    frame(services, 10);
    frame(services, 20);
    await screen.findByText('Captura enviada e gravada.');

    fireEvent.click(screen.getByRole('button', { name: 'Nova captura' }));
    space();
    frame(services, 100);
    frame(services, 110);

    await waitFor(() => expect(services.api.captureCalls).toHaveLength(2));
    expect(services.api.captureCalls.map((c) => c.captureId)).toEqual([
      'capture-id-1',
      'capture-id-2',
    ]);
  });

  it('stops listening to the sensor when the screen closes', async () => {
    const services = fakeServices();
    services.api.participants = [participant(1)];
    const view = renderWith(services, <CaptureScreen participantId="p-1" />);
    await screen.findByText('Participante HC-0001');

    view.unmount();

    expect(services.sensor.stops).toBe(services.sensor.connects);
  });
});
