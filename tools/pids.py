#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""段落编号（data-pid）工具，供批注工作流使用。

用法：
  python3 tools/pids.py check  [文件...]   # 报告每文件的 pid 数、重复、空号
  python3 tools/pids.py assign [文件...]   # 给缺 data-pid 的块补号（该文件最大号 +1 起）

默认处理 index.html、template.html 与 chapters/*.html。
只注入属性，不改动内容、不重排、不换行；已有编号一律不动。
"""
import glob
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PID = re.compile(r'data-pid="([^"]*)"')
TAG = re.compile(r'<([a-zA-Z0-9]+)\b([^>]*)>')
TARGET_TAGS = {'p', 'li', 'tr', 'figure', 'h2', 'h3'}
SKIP_CLASS = ('toc',)  # 目录条目不参与编号


def targets(argv):
    if argv:
        return [a for a in argv if os.path.isfile(a)]
    files = [os.path.join(ROOT, 'index.html'), os.path.join(ROOT, 'template.html')]
    files += sorted(glob.glob(os.path.join(ROOT, 'chapters', '*.html')))
    return [f for f in files if os.path.isfile(f)]


def is_target(tag, attrs):
    t = tag.lower()
    if t in TARGET_TAGS:
        m = re.search(r'class="([^"]*)"', attrs)
        cls = m.group(1) if m else ''
        if any(k in cls for k in SKIP_CLASS):
            return False
        return True
    if t == 'div' and re.search(r'class="[^"]*\bformula\b', attrs):
        return True
    return False


def numbers(text):
    return [int(x[1:]) for x in PID.findall(text) if x.startswith('p') and x[1:].isdigit()]


def rel(path):
    try:
        return os.path.relpath(path, ROOT)
    except ValueError:
        return path


def cmd_check(files):
    bad = 0
    for path in files:
        text = open(path, encoding='utf-8').read()
        got = PID.findall(text)
        if not got:
            print('%-34s 无 data-pid，需要先 assign' % rel(path))
            continue
        dup = sorted({x for x in got if got.count(x) > 1})
        nums = sorted(numbers(text))
        gaps = [n for n in range(1, (max(nums) + 1) if nums else 1) if n not in nums]
        note = ''
        if dup:
            note += '  重复: %s' % ','.join(dup)
            bad += len(dup)
        if gaps:
            note += '  空号: %s' % ','.join('p%d' % g for g in gaps)
        print('%-34s %3d 个  最大 p%d%s' % (rel(path), len(got), max(nums) if nums else 0, note))
    return 1 if bad else 0


def cmd_assign(files):
    for path in files:
        text = open(path, encoding='utf-8').read()
        state = {'n': (max(numbers(text)) + 1) if numbers(text) else 1, 'added': 0}

        def repl(m):
            tag, attrs = m.group(1), m.group(2)
            if 'data-pid' in attrs or not is_target(tag, attrs):
                return m.group(0)
            state['added'] += 1
            pid = 'p%d' % state['n']
            state['n'] += 1
            return '<%s%s data-pid="%s">' % (tag, attrs, pid)

        new = TAG.sub(repl, text)
        if new != text:
            open(path, 'w', encoding='utf-8').write(new)
        print('%-34s 新增 %d 个编号（到 p%d）' % (rel(path), state['added'], state['n'] - 1))
    return 0


if __name__ == '__main__':
    if len(sys.argv) < 2 or sys.argv[1] not in ('check', 'assign'):
        print(__doc__)
        sys.exit(1)
    cmd = sys.argv[1]
    fs = targets(sys.argv[2:])
    sys.exit(cmd_check(fs) if cmd == 'check' else cmd_assign(fs))
