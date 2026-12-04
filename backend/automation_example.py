"""An on-demand SMA example with local model replies and a fresh paper ledger."""
from contextlib import closing
from datetime import datetime, timedelta, timezone

from backend.candles import one_minute_candles
from backend.decisions import evaluate
from backend.indicators import add_sma
from backend.observations import connect, record
from backend.paper import apply_receipt, execute_action, initialize, shares_for
from backend.review import run_review
from backend.strategy import STRATEGY_ID
from backend.timeframes import aggregate


def _example_tick(db, timestamp, price):
    record(db, {'id': 'AAPL', 'time': str(int(timestamp.timestamp() * 1000)), 'price': price},
           timestamp.isoformat())
    return db.execute('SELECT MAX(id) FROM receipts').fetchone()[0]


def _example_review(snapshot, analyst, facts, key, image):
    return {'answers': [{'type': 'choice', 'name': 'verdict', 'choice': 'accept'}]}


def run_example():
    opening = datetime(2026, 11, 9, 14, 30, tzinfo=timezone.utc)
    prices = [103, 101, 98, 99, 102]
    close = opening + timedelta(minutes=len(prices))
    with closing(connect(':memory:')) as db:
        initialize(db)
        for offset, price in enumerate(prices):
            _example_tick(db, opening + timedelta(minutes=offset, seconds=1), price)
        minutes = one_minute_candles(db, 'AAPL', now=close, as_of_receipt=True)
        bars = aggregate([{'candle': m['candle'], 'available_at': close} for m in minutes],
                         [(opening, opening + timedelta(hours=6, minutes=30))], '1m', close)
        selected = add_sma(bars, 2, 3)[-1]
        starting_cash = db.execute('SELECT cash FROM paper_account WHERE id=1').fetchone()[0]
        snapshot = {'symbol': 'AAPL', 'strategy_id': STRATEGY_ID, 'sma': selected['sma'],
                    'candle': selected['candle'], 'order_size': 4,
                    'account': {'cash': starting_cash, 'shares': shares_for(db, 'AAPL')}}
        proposal = 'buy'  # Fixed analyst reply for the labeled example.
        status, explanation = evaluate(snapshot, proposal)
        review = run_review(snapshot, {'paper_action': proposal}, explanation, status,
                            'offline-example', reviewer=_example_review)
        status = review['final_check']['status']
        result = {'crossover': selected['sma']['signal'], 'short_sma': selected['sma']['short'],
                  'long_sma': selected['sma']['long'], 'proposal': proposal, 'review': review['verdict'],
                  'check': status, 'starting_cash': starting_cash, 'quantity': snapshot['order_size'],
                  'explanation': explanation, 'status': 'skipped', 'fill_price': None}
        if status == 'valid' and review['verdict'] == 'accept':
            order = execute_action(db, request_id='example-buy', symbol='AAPL', action=proposal,
                                   quantity=snapshot['order_size'], mode='replay', scope='example',
                                   cursor=db.execute('SELECT MAX(id) FROM receipts').fetchone()[0])
            receipt = _example_tick(db, close + timedelta(seconds=1), 100)
            apply_receipt(db, receipt, 'replay', 'example')
            result['status'], result['fill_price'] = db.execute(
                'SELECT o.status,f.price FROM paper_orders o LEFT JOIN paper_fills f ON f.order_id=o.id '
                'WHERE o.id=?', (order['order_id'],)).fetchone()
        result['cash'] = db.execute('SELECT cash FROM paper_account WHERE id=1').fetchone()[0]
        result['shares'] = shares_for(db, 'AAPL')
        return result
