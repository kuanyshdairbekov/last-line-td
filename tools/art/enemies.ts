// Враги. Генератор спекает их в кадры цикла ходьбы (тело смотрит вправо, масштаб r/8 уже применён).
// Код тела перенесён из оригинального index.html без изменений (кроме орбиты демона: tm*2 вместо tm*1.8 для бесшовного цикла).
/* eslint-disable no-var */
import { G, INK, TAU, circ, ell, rr, ol, fo, star4, eye, face, ribbonBow } from './helpers';
import type { EnemyType } from '../../src/game/data';
import { ENEMY, ENEMY_LIFT } from '../../src/game/data';
import { snowmanBody, snowballBody } from './xmas';

function body(g: G, ty: EnemyType, st: number, tm: number) {
  const e = { ph: 0 }; let i: number;
    if (ty === 'grunt') {
      var GS = '#8fd36a', GD = '#5aa43f';
      g.beginPath(); g.rect(-3.4 + st * 1.6, 4, 2.8, 4.4); fo(g, GD, 0.8);
      g.beginPath(); g.rect(0.8 - st * 1.6, 4, 2.8, 4.4); fo(g, GD, 0.8);
      g.save(); g.translate(3.5, 0.5); g.rotate(-1.0 + st * 0.5);
      g.beginPath(); g.rect(0, -1, 8, 2); fo(g, '#a0683a', 0.8);
      g.beginPath(); g.ellipse(10.5, 0, 3.6, 2.9, 0, 0, 6.283); fo(g, '#8a5a33', 0.9);
      g.fillStyle = '#efe4c8'; circ(g, 10.5, -2.6, 0.9); circ(g, 12.6, 0.8, 0.9); circ(g, 9, 2.6, 0.9);
      g.restore();
      g.beginPath(); g.ellipse(0, 1.8, 4.6, 4.4, 0, 0, 6.283); fo(g, GS, 1);
      g.beginPath(); g.moveTo(-4, 4); g.lineTo(4, 4); g.lineTo(3, 7); g.lineTo(-3, 7); g.closePath(); fo(g, '#a0683a', 0.8);
      g.beginPath(); g.moveTo(-5, -4.5); g.lineTo(-11.5, -8.5); g.lineTo(-5.6, -1.8); g.closePath(); fo(g, GS, 0.9);
      g.beginPath(); g.moveTo(5, -4.5); g.lineTo(11.5, -8.5); g.lineTo(5.6, -1.8); g.closePath(); fo(g, GS, 0.9);
      face(g, 0, -4.4, 6.4, GS, '#ffd93b', 1, 0.95, function () {
        g.beginPath(); g.moveTo(-1.8, -10.4); g.lineTo(0.4, -15); g.lineTo(2.4, -10.2); g.closePath(); fo(g, '#2f5a2a', 0.8);
      });
      g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(-2.4, -0.7); g.lineTo(-1.2, -0.7); g.lineTo(-1.8, 1); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(2.4, -0.7); g.lineTo(1.2, -0.7); g.lineTo(1.8, 1); g.closePath(); g.fill();
    } else if (ty === 'runner') {
      var NV = '#2b3a67';
      g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1; g.lineCap = 'round';
      for (i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(-9, -2 + i * 3.6); g.lineTo(-17 - Math.abs(st) * 4, -2 + i * 3.6); g.stroke(); }
      g.beginPath(); g.moveTo(-2, -3.2); g.quadraticCurveTo(-8, -3 + st * 2, -15, -6.4 + st * 3); g.lineTo(-15, -3.4 + st * 3); g.quadraticCurveTo(-8, st * 2, -2, 0); g.closePath(); fo(g, '#ff4d6d', 0.9);
      g.save(); g.translate(-1, 3.5); g.rotate(st * 0.9); g.beginPath(); g.rect(-1.5, 0, 3, 5); fo(g, NV, 0.8); g.restore();
      g.save(); g.translate(1, 3.5); g.rotate(-st * 0.9); g.beginPath(); g.rect(-1.5, 0, 3, 5); fo(g, NV, 0.8); g.restore();
      g.save(); g.rotate(0.25); g.beginPath(); g.ellipse(0, 0.5, 4, 5, 0, 0, 6.283); fo(g, NV, 1); g.fillStyle = '#ff4d6d'; g.fillRect(-4, 1.6, 8, 1.6); g.restore();
      g.strokeStyle = INK; g.lineWidth = 3.4; g.beginPath(); g.moveTo(2, -1); g.lineTo(7, 2 + st); g.stroke();
      g.strokeStyle = NV; g.lineWidth = 2; g.beginPath(); g.moveTo(2, -1); g.lineTo(7, 2 + st); g.stroke();
      g.beginPath(); g.moveTo(7, 2 + st); g.lineTo(10, 0.6 + st); g.lineTo(13, 2 + st); g.lineTo(10, 3.4 + st); g.closePath(); fo(g, '#dfe6f5', 0.7);
      g.beginPath(); g.arc(0.8, -6.6, 6, 0, 6.283); fo(g, NV, 1);
      g.beginPath(); g.ellipse(1.6, -6.4, 4.6, 2.6, 0, 0, 6.283); fo(g, '#ffe2c8', 0.8);
      eye(g, -0.6, -6.4, '#33c9ff', 0.78, 0.6); eye(g, 3.8, -6.4, '#33c9ff', 0.78, 0.6);
      g.beginPath(); g.rect(-3.6, -10.8, 9.6, 2.4); fo(g, '#cfd6e6', 0.8); g.fillStyle = '#6a7390'; g.fillRect(0.8, -10.3, 2, 1.4);
      g.beginPath(); g.moveTo(-5, -9); g.quadraticCurveTo(-9, -10 + st, -11, -7 + st * 2); g.lineTo(-9, -6.6 + st * 2); g.quadraticCurveTo(-7, -8, -4.6, -7); g.closePath(); fo(g, '#ff4d6d', 0.8);
    } else if (ty === 'flyer') {
      var fl = Math.sin(tm * 15 + e.ph);
      g.save(); g.translate(-1, -4);
      for (i = 0; i < 5; i++) {
        g.save(); g.rotate(-2.5 + i * 0.35 + fl * 0.45);
        g.beginPath(); g.ellipse(9, 0, 11 - i * 1.2, 2.8, 0, 0, 6.283); g.fillStyle = '#2e2a4f'; g.fill(); ol(g, 0.9);
        g.strokeStyle = '#8a6fe0'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(1, 0); g.lineTo(15 - i, 0); g.stroke();
        g.restore();
      }
      g.restore();
      g.strokeStyle = '#e8c070'; g.lineWidth = 1.2; g.lineCap = 'round';
      g.beginPath(); g.moveTo(-1.6, 5); g.lineTo(-2.4, 8.4); g.moveTo(1.6, 5); g.lineTo(2.4, 8.4); g.stroke();
      g.beginPath(); g.ellipse(0, 1.2, 4.4, 4.8, 0, 0, 6.283); fo(g, '#2e2a4f', 1);
      g.fillStyle = '#ffffff'; ell(g, 0.4, 2.2, 2.2, 2.6);
      g.beginPath(); g.moveTo(-5, -6); g.lineTo(-10, -9.4); g.lineTo(-6.4, -3.4); g.closePath(); fo(g, '#ffffff', 0.8);
      g.beginPath(); g.moveTo(5, -6); g.lineTo(9, -9.4); g.lineTo(6.4, -3.4); g.closePath(); fo(g, '#ffffff', 0.8);
      g.beginPath(); g.arc(0, -5.4, 6.4, 0, 6.283); fo(g, '#ff8a78', 1);
      g.fillStyle = 'rgba(255,255,255,.5)'; ell(g, -2.4, -9, 2.6, 1.2);
      g.beginPath(); g.moveTo(5, -5.6); g.lineTo(12.8, -4.2); g.lineTo(5.2, -2.6); g.closePath(); fo(g, '#ff6b5a', 0.9);
      eye(g, -1.9, -6, '#ffd23a', 0.95, 0.5); eye(g, 2.6, -6, '#ffd23a', 0.95, 0.5);
      g.strokeStyle = INK; g.lineWidth = 1; g.beginPath(); g.moveTo(-4.6, -9); g.lineTo(-0.8, -8); g.moveTo(5, -9); g.lineTo(1.4, -8); g.stroke();
      g.beginPath(); g.rect(-2.6, -13.4, 5.2, 3.6); fo(g, '#2a2540', 0.8); g.fillStyle = '#ffffff'; g.fillRect(-0.6, -13, 1.2, 3);
    } else if (ty === 'healer') {
      var HK = '#2e2850';
      g.beginPath(); g.ellipse(-1.2, -1, 6.4, 10.4, 0, 0, 6.283); fo(g, HK, 1);
      g.beginPath(); g.moveTo(-4.4, 0); g.lineTo(4.4, 0); g.lineTo(7.4, 8); g.lineTo(-7.4, 8); g.closePath(); fo(g, '#ff4a5f', 1);
      g.beginPath(); g.moveTo(-4.2, -3.4); g.lineTo(4.2, -3.4); g.lineTo(4.4, 1); g.lineTo(-4.4, 1); g.closePath(); fo(g, '#ffffff', 1);
      g.strokeStyle = INK; g.lineWidth = 3.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(3, -1); g.lineTo(9, -10); g.stroke();
      g.strokeStyle = '#e9c58a'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(3, -1); g.lineTo(9, -10); g.stroke();
      g.beginPath(); g.moveTo(9, -10); g.lineTo(13, -9); g.lineTo(11.4, -11); g.lineTo(14, -12.6); g.lineTo(9.6, -12.2); g.closePath(); fo(g, '#ffffff', 0.7);
      var ob = Math.sin(tm * 4 + e.ph);
      var og2 = g.createRadialGradient(-9.5, -9 + ob * 1.5, 0.5, -9.5, -9 + ob * 1.5, 6); og2.addColorStop(0, 'rgba(200,255,190,1)'); og2.addColorStop(1, 'rgba(120,230,110,0)');
      g.fillStyle = og2; circ(g, -9.5, -9 + ob * 1.5, 6); g.fillStyle = '#e6ffd8'; circ(g, -9.5, -9 + ob * 1.5, 1.8);
      face(g, 0, -8, 6.6, '#ffe6d5', '#46d17a', 1, 0.98, function () {
        g.beginPath(); g.arc(0, -8, 7.2, 3.2, 6.2);
        g.lineTo(5.4, -7.4); g.lineTo(3.4, -9.6); g.lineTo(2, -6.4); g.lineTo(0, -9.2); g.lineTo(-2, -6.4); g.lineTo(-3.6, -9.6); g.lineTo(-5.4, -7.4);
        g.closePath(); fo(g, HK, 1);
      });
      ribbonBow(g, -5.4, -13.6, '#ff4a5f', 0.9);
    } else if (ty === 'knight') {
      g.beginPath(); g.rect(-3.8 + st * 1.4, 4, 3.2, 4.6); fo(g, '#2b2f4f', 0.8);
      g.beginPath(); g.rect(0.6 - st * 1.4, 4, 3.2, 4.6); fo(g, '#2b2f4f', 0.8);
      g.beginPath(); g.moveTo(-5.4, -3.6); g.lineTo(5.4, -3.6); g.lineTo(6, 5); g.lineTo(-6, 5); g.closePath(); fo(g, '#b9323f', 1);
      g.strokeStyle = '#ffd36a'; g.lineWidth = 0.8; for (i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-5.4, -1 + i * 2.6); g.lineTo(5.4, -1 + i * 2.6); g.stroke(); }
      g.beginPath(); g.rect(-9.4, -4.4, 4.2, 5.6); fo(g, '#8f2530', 0.9); g.beginPath(); g.rect(5.2, -4.4, 4.2, 5.6); fo(g, '#8f2530', 0.9);
      g.save(); g.translate(6, 0.5); g.rotate(-0.6 + st * 0.25);
      g.beginPath(); g.moveTo(0, -1.1); g.lineTo(16, -1.1); g.lineTo(19, 0.2); g.lineTo(16, 1.1); g.lineTo(0, 1.1); g.closePath(); fo(g, '#eaf2ff', 0.8);
      g.strokeStyle = '#ffffff'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(1, -0.3); g.lineTo(16, -0.3); g.stroke();
      g.beginPath(); g.arc(0, 0, 2.3, 0, 6.283); fo(g, '#ffd36a', 0.8);
      g.beginPath(); g.rect(-6, -1.3, 6, 2.6); fo(g, '#2a2a46', 0.8);
      g.restore();
      face(g, 0, -9, 6.4, '#ffe0c8', '#7a4a2a', 1, 0.95, null);
      g.strokeStyle = INK; g.lineWidth = 1.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(-4.8, -11.6); g.lineTo(-1, -10.2); g.moveTo(4.8, -11.6); g.lineTo(1, -10.2); g.stroke();
      g.beginPath(); g.arc(0, -9.6, 7.4, 3.3, 6.1); g.closePath(); fo(g, '#6d7694', 1);
      g.strokeStyle = '#ffd36a'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-7.2, -10.7); g.lineTo(7.2, -10.7); g.stroke();
      g.beginPath(); g.moveTo(-7.2, -10.6); g.lineTo(-9.6, -5.6); g.lineTo(-6.6, -6.2); g.closePath(); fo(g, '#8f2530', 0.8);
      g.beginPath(); g.moveTo(7.2, -10.6); g.lineTo(9.6, -5.6); g.lineTo(6.6, -6.2); g.closePath(); fo(g, '#8f2530', 0.8);
      g.beginPath(); g.arc(0, -16.6, 5.2, 3.5, 5.9); g.arc(0, -15.2, 4.2, 5.9, 3.5, true); g.closePath(); fo(g, '#ffd36a', 0.8);
    } else if (ty === 'tank') {
      var SQ = '#b3adc4', SD = '#8a84a3', gp = 0.6 + 0.4 * Math.sin(tm * 4 + e.ph);
      g.beginPath(); g.rect(-4.8, 4, 4, 4.6); fo(g, SD, 0.9); g.beginPath(); g.rect(0.8, 4, 4, 4.6); fo(g, SD, 0.9);
      g.beginPath(); g.arc(-8.6, 1.2 - st * 1.6, 3.4, 0, 6.283); fo(g, SD, 1);
      rr(g, -7, -3, 14, 10.4, 3); fo(g, SQ, 1.1);
      g.fillStyle = '#7bc47a'; ell(g, -3.5, -2.8, 3.2, 1.5); circ(g, 4, 6.4, 1.4);
      g.strokeStyle = 'rgba(127,224,255,' + gp + ')'; g.lineWidth = 1.2; g.lineCap = 'round';
      g.beginPath(); g.moveTo(-3.5, 0.5); g.lineTo(-1, 0.5); g.lineTo(-1, 3.5); g.moveTo(2, 0); g.lineTo(4.5, 0); g.lineTo(4.5, 2.5); g.moveTo(-2, 5.2); g.lineTo(2, 5.2); g.stroke();
      rr(g, -5, -11.6, 10, 8.4, 2.6); fo(g, SQ, 1.1);
      g.fillStyle = '#7fe0ff'; ell(g, -2.2, -7.8, 1.7, 2.3); ell(g, 2.2, -7.8, 1.7, 2.3);
      g.fillStyle = '#ffffff'; circ(g, -2.7, -8.6, 0.7); circ(g, 1.7, -8.6, 0.7);
      g.beginPath(); g.arc(8.8, 1.2 + st * 1.6, 3.8, 0, 6.283); fo(g, SQ, 1.1);
    } else if (ty === 'snowman') {
      snowmanBody(g, st, tm);
    } else if (ty === 'snowball') {
      snowballBody(g, st);
    } else if (ty === 'ram') {
      var OB = '#6fa8ff', OD = '#4f84e0';
      g.beginPath(); g.rect(-4.6 + st * 1.4, 3.6, 3.6, 5); fo(g, OD, 0.9); g.beginPath(); g.rect(1 - st * 1.4, 3.6, 3.6, 5); fo(g, OD, 0.9);
      g.beginPath(); g.ellipse(0, 1.6, 6.4, 5.8, 0, 0, 6.283); fo(g, OB, 1.1);
      g.beginPath(); g.moveTo(-5, 4.6); g.lineTo(5, 4.6); g.lineTo(4, 8); g.lineTo(-4, 8); g.closePath(); fo(g, '#ffd23a', 0.9);
      g.strokeStyle = INK; g.lineWidth = 1; for (i = -3; i <= 3; i += 2) { g.beginPath(); g.moveTo(i, 5); g.lineTo(i * 0.8, 7.8); g.stroke(); }
      g.beginPath(); g.moveTo(-3.6, -11); g.quadraticCurveTo(-6.4, -16, -3.4, -18); g.quadraticCurveTo(-3, -14.4, -1.2, -11.6); g.closePath(); fo(g, '#fff1d0', 0.9);
      g.beginPath(); g.moveTo(3.6, -11); g.quadraticCurveTo(6.4, -16, 3.4, -18); g.quadraticCurveTo(3, -14.4, 1.2, -11.6); g.closePath(); fo(g, '#fff1d0', 0.9);
      g.beginPath(); g.arc(0, -6.6, 6.6, 0, 6.283); fo(g, OB, 1.1);
      g.beginPath(); g.moveTo(-5.4, -11.4); g.lineTo(-3, -14.6); g.lineTo(-1.2, -11.6); g.lineTo(1, -14.8); g.lineTo(3, -11.6); g.lineTo(5.4, -14.4); g.lineTo(5.8, -10.4); g.closePath(); fo(g, '#2a2650', 0.9);
      eye(g, -2.7, -7.4, '#ffd23a', 1, 0.5); eye(g, 2.7, -7.4, '#ffd23a', 1, 0.5);
      g.strokeStyle = INK; g.lineWidth = 1.3; g.lineCap = 'round'; g.beginPath(); g.moveTo(-5.4, -11); g.lineTo(-1.2, -9); g.moveTo(5.4, -11); g.lineTo(1.2, -9); g.stroke();
      g.fillStyle = '#4a1a2a'; ell(g, 0, -2.8, 3.2, 1.6);
      g.beginPath(); g.moveTo(-3, -3.4); g.lineTo(-1.6, -3.4); g.lineTo(-2.4, -6.4); g.closePath(); fo(g, '#ffffff', 0.7);
      g.beginPath(); g.moveTo(3, -3.4); g.lineTo(1.6, -3.4); g.lineTo(2.4, -6.4); g.closePath(); fo(g, '#ffffff', 0.7);
      g.strokeStyle = INK; g.lineWidth = 3.8; g.beginPath(); g.moveTo(-5, -0.4); g.lineTo(2, 3); g.moveTo(5, -0.4); g.lineTo(10, 3); g.stroke();
      g.strokeStyle = OB; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-5, -0.4); g.lineTo(2, 3); g.moveTo(5, -0.4); g.lineTo(10, 3); g.stroke();
      rr(g, -2, 1.4, 22, 6.4, 2.6); fo(g, '#9a6a3a', 1.1);
      g.strokeStyle = 'rgba(60,30,10,.55)'; g.lineWidth = 0.8; for (i = 0; i < 4; i++) { g.beginPath(); g.moveTo(1 + i * 4.5, 2); g.lineTo(2.4 + i * 4.5, 7); g.stroke(); }
      g.beginPath(); g.rect(14.6, 1.2, 2.6, 6.8); fo(g, '#6a7390', 0.8);
      g.beginPath(); g.ellipse(20.4, 4.6, 2, 3.2, 0, 0, 6.283); fo(g, '#d9a96a', 0.9);
      g.beginPath(); g.moveTo(21.4, 1.8); g.lineTo(25.4, 4.6); g.lineTo(21.4, 7.4); g.closePath(); fo(g, '#c7ced6', 0.8);
    } else {
      var pu = 0.5 + 0.5 * Math.sin(tm * 4), cw = Math.sin(tm * 4) * 2;
      var au = g.createRadialGradient(0, -3, 3, 0, -3, 24); au.addColorStop(0, 'rgba(200,90,255,' + (0.5 + pu * 0.2) + ')'); au.addColorStop(1, 'rgba(200,90,255,0)');
      g.fillStyle = au; circ(g, 0, -3, 24);
      for (i = 0; i < 3; i++) {
        var oa = tm * 2 + i * 2.094, ox = Math.cos(oa) * 13, oy = -3 + Math.sin(oa) * 5;
        g.fillStyle = '#7a2fd0'; circ(g, ox, oy, 2.4); g.fillStyle = '#ffd0ff'; star4(g, ox, oy, 1.8);
      }
      g.beginPath(); g.moveTo(-4, -5); g.bezierCurveTo(-13, -6 + cw, -17, 4 + cw, -13, 10); g.lineTo(-9, 8 + cw); g.lineTo(-6, 10); g.lineTo(-2, 8); g.lineTo(5, 9); g.bezierCurveTo(7, 2, 6, -3, 4, -5); g.closePath(); fo(g, '#5a1f7a', 1);
      g.beginPath(); g.moveTo(-4, -5); g.bezierCurveTo(-9, -4 + cw, -11, 2 + cw, -9, 7); g.lineTo(-3, 6); g.lineTo(3, 5); g.bezierCurveTo(4, 1, 3, -3, 4, -5); g.closePath(); g.fillStyle = '#c2306e'; g.fill();
      g.beginPath(); g.rect(-4 + st * 1.2, 5, 3.4, 4); fo(g, '#241a3d', 0.8); g.beginPath(); g.rect(0.6 - st * 1.2, 5, 3.4, 4); fo(g, '#241a3d', 0.8);
      g.beginPath(); g.moveTo(-5.6, -3.6); g.lineTo(5.6, -3.6); g.lineTo(6.6, 6); g.lineTo(-6.6, 6); g.closePath(); fo(g, '#241a3d', 1);
      g.strokeStyle = '#ffd36a'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, -3.4); g.lineTo(0, 5.8); g.moveTo(-6, 1.6); g.lineTo(6, 1.6); g.stroke();
      g.beginPath(); g.rect(-6.4, -4.6, 3.6, 3.6); fo(g, '#3a2860', 0.8); g.beginPath(); g.rect(2.8, -4.6, 3.6, 3.6); fo(g, '#3a2860', 0.8);
      g.save(); g.translate(5, 0); g.rotate(-0.7 + st * 0.15);
      g.beginPath(); g.moveTo(0, -1.2); g.lineTo(15, -1.2); g.lineTo(18.4, 0); g.lineTo(15, 1.2); g.lineTo(0, 1.2); g.closePath(); fo(g, '#3a2860', 0.8);
      g.strokeStyle = '#d28bff'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(1, 0); g.lineTo(16, 0); g.stroke();
      g.beginPath(); g.rect(-4, -1.1, 4, 2.2); fo(g, '#ffd36a', 0.7);
      g.restore();
      g.beginPath(); g.moveTo(-6, -10); g.bezierCurveTo(-13, -8, -12, 2, -8, 4); g.lineTo(8, 4); g.bezierCurveTo(12, 2, 13, -8, 6, -10); g.closePath(); fo(g, '#3a1058', 1);
      g.beginPath(); g.moveTo(-5.4, -15); g.quadraticCurveTo(-8.6, -21, -5, -24); g.quadraticCurveTo(-4.4, -19.6, -2, -16); g.closePath(); fo(g, '#fff1d0', 0.9);
      g.beginPath(); g.moveTo(5.4, -15); g.quadraticCurveTo(8.6, -21, 5, -24); g.quadraticCurveTo(4.4, -19.6, 2, -16); g.closePath(); fo(g, '#fff1d0', 0.9);
      face(g, 0, -10, 7.4, '#f4dcd8', '#ff2a55', 1, 1.1, function () {
        g.beginPath(); g.arc(0, -10, 8, 3.2, 6.2);
        g.lineTo(6, -9.4); g.lineTo(4, -11.8); g.lineTo(2.6, -7.8); g.lineTo(0.2, -11); g.lineTo(-2.2, -7.6); g.lineTo(-4, -11.8); g.lineTo(-6, -9.4);
        g.closePath(); fo(g, '#3a1058', 1);
        g.strokeStyle = '#8a3fd0'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-3, -16.6); g.lineTo(-1.4, -12.6); g.moveTo(3.4, -16.4); g.lineTo(1.8, -12.4); g.stroke();
      });
      g.beginPath(); g.moveTo(-4.6, -16.6); g.lineTo(4.6, -16.6); g.lineTo(0, -14.4); g.closePath(); fo(g, '#ffd36a', 0.8);
      g.fillStyle = '#ff2a55'; circ(g, 0, -15.8, 1);
      g.beginPath(); g.moveTo(-1, -4.8); g.lineTo(0.2, -3.2); g.lineTo(1.4, -4.8); g.closePath(); g.fillStyle = '#ffffff'; g.fill();
    }
}

/** Кадр врага: тень + тело. Начало координат — позиция врага на дороге. */
export function enemyFrame(g: G, ty: EnemyType, st: number, tm: number) {
  const r = ENEMY[ty].r, k = r / 8, lift = ENEMY_LIFT[ty];
  const bob = lift ? Math.sin(tm * 5) * 1.6 : Math.abs(st) * 1.4;
  g.save();
  g.fillStyle = 'rgba(40,20,70,' + (lift ? 0.2 : 0.3) + ')'; ell(g, 0, r + 1.5, r * (lift ? 0.8 : 1.15), r * 0.42);
  g.translate(0, -lift - bob * k); g.scale(k, k);
  body(g, ty, st, tm);
  g.restore();
}

/** Пунктирное кольцо заморозки с тремя снежинками (вращается в игре). */
export function slowRing(g: G, r: number) {
  g.strokeStyle = 'rgba(160,225,255,.95)'; g.lineWidth = 1.5; g.setLineDash([3, 3]); g.beginPath(); g.arc(0, 0, r + 6, 0, TAU); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#dff6ff'; for (let i = 0; i < 3; i++) { const sa = i * 2.094; star4(g, Math.cos(sa) * (r + 6), Math.sin(sa) * (r + 6), 2.2); }
}
/** Аура лечения шаманки, радиус 80. */
export function healerAura(g: G) {
  g.strokeStyle = 'rgba(139,224,122,1)'; g.lineWidth = 1.2; g.setLineDash([3, 4]);
  g.beginPath(); g.arc(0, 0, 80, 0, TAU); g.stroke(); g.setLineDash([]);
}
/** Значок брони у полоски здоровья. */
export function armorIcon(g: G) {
  g.beginPath(); g.moveTo(-2.7, -1); g.lineTo(2.7, -1); g.lineTo(2.7, 2); g.lineTo(0, 5); g.lineTo(-2.7, 2); g.closePath(); fo(g, '#c3cde0', 0.8);
}
void INK; void circ; void rr; void ol; void eye; void face; void ribbonBow;
