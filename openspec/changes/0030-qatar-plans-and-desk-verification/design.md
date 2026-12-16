# 0030 design

- `PLANS` in `install.py` is the seed. `Aqar Subscription Plan` is the live source, changed by staff. A migrate does not overwrite staff values.
- `public.list_plans` returns only plans marked *on website*. The site caches it for 60 seconds. If it fails, the page says so and shows no price.
- A range is stored as its lowest price plus *price from*.
- A company may choose only plans for its own kind. Enterprise is set by staff.
- The desk buttons call `admin.decide_verification`, the same function as `/workspace/admin`, so both leave the same audit record and send the same message.
- The browser demo keeps its three sample plans.
