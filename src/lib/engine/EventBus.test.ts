import { expect, it, vi } from 'vite-plus/test';
import { EventBus } from './EventBus.ts';

interface Events {
	restart: void;
	score: { score: number };
}

it('delivers a payload to every listener of that event', () => {
	const bus = new EventBus<Events>();
	const [a, b, other] = [vi.fn(), vi.fn(), vi.fn()];
	bus.on('score', a);
	bus.on('score', b);
	bus.on('restart', other);
	bus.emit('score', { score: 3 });
	expect(a).toHaveBeenCalledExactlyOnceWith({ score: 3 });
	expect(b).toHaveBeenCalledOnce();
	expect(other).not.toHaveBeenCalled();
});

it('stops after the returned function was called', () => {
	const bus = new EventBus<Events>();
	const listener = vi.fn();
	const stop = bus.on('restart', listener);
	stop();
	bus.emit('restart');
	expect(listener).not.toHaveBeenCalled();
});

it('does not skip anyone when a listener leaves during an event', () => {
	const bus = new EventBus<Events>();
	const last = vi.fn();
	const stop = bus.on('restart', () => stop());
	bus.on('restart', last);
	bus.emit('restart');
	expect(last).toHaveBeenCalledOnce();
});
