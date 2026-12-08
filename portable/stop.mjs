import { connect } from 'node:net';
import { pipe } from './common.mjs';
const socket = connect(pipe);
socket.on('connect', () => socket.write('stop\n'));
socket.on('data', data => process.stdout.write(data));
socket.on('error', () => { console.log('This package is not running.'); });
socket.setTimeout(5000, () => socket.destroy());
