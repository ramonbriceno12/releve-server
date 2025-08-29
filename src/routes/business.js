import express from "express";
import { pool } from "../db/db.js";

export const businessRouter = express.Router();

// Get approved businesses
// Get approved businesses with filters
businessRouter.get("/", async (req, res) => {
    try {
        const { category, q } = req.query;

        let query = `
        select b.id, b.name, b.description,
               c.name as category_name, c.slug as category_slug,
               b.website, b.phone, b.email, b.city,
               b.lat, b.lng, b.avatar_url, b.default_visit_credit, b.requirements
        from business b
        left join business_category c on c.id = b.category_id
        where b.status = 'approved' and b.is_active = true
      `;
        const params = [];
        let idx = 1;

        if (category) {
            query += ` and c.slug = $${idx++}`;
            params.push(category);
        }
        if (q) {
            query += ` and (b.name ilike $${idx} or b.description ilike $${idx})`;
            params.push(`%${q}%`);
        }

        query += " order by b.created_at desc";
        const result = await pool.query(query, params);

        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to fetch businesses" });
    }
});


// Get single business by id
businessRouter.get("/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query(
            `
      select 
        b.id, 
        b.name, 
        b.description, 
        c.name as category_name,
        c.slug as category_slug,
        b.website, 
        b.phone, 
        b.email, 
        b.city, 
        b.lat, 
        b.lng, 
        b.avatar_url, 
        b.default_visit_credit, 
        b.requirements
      from business b
      left join business_category c on c.id = b.category_id
      where b.id = $1 and b.status = 'approved'
      `,
            [id]
        );

        if (result.rowCount === 0)
            return res.status(404).json({ error: "Business not found" });

        res.json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to fetch business" });
    }
});

// Get slots for a business (unchanged)
businessRouter.get("/:id/slots", async (req, res) => {
    try {
        const { id } = req.params;

        // generate next 7 days
        const startDate = new Date();
        const endDate = new Date();
        endDate.setDate(startDate.getDate() + 7);

        const slotsRes = await pool.query(
            `
      with days as (
        select generate_series($1::date, $2::date, interval '1 day')::date as d
      ),
      base_slots as (
        select d, ba.start_time, ba.end_time, ba.max_visits, ba.weekday
        from days
        join business_availability ba
          on ba.business_id = $3
         and extract(dow from d) = ba.weekday
      ),
      hours as (
        select d, gs as slot_start, gs + interval '1 hour' as slot_end,
               ba.max_visits
        from base_slots ba,
             generate_series(d + ba.start_time, d + ba.end_time - interval '1 hour', interval '1 hour') gs
      ),
      booked as (
        select scheduled_start, scheduled_end, count(*) as booked_count
        from visit_session
        where business_id = $3
          and status in ('approved','checked_in','proof_submitted','approved_proof')
        group by scheduled_start, scheduled_end
      )
      select h.d, h.slot_start, h.slot_end, h.max_visits,
             coalesce(b.booked_count,0) as booked,
             (h.max_visits - coalesce(b.booked_count,0)) as available
      from hours h
      left join booked b
        on h.slot_start = b.scheduled_start
       and h.slot_end   = b.scheduled_end
      where (h.max_visits - coalesce(b.booked_count,0)) > 0
      order by h.d, h.slot_start
      `,
            [startDate, endDate, id]
        );

        res.json(slotsRes.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to fetch slots" });
    }
});
