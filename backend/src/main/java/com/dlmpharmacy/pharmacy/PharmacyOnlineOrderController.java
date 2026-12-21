package com.dlmpharmacy.pharmacy;

import com.dlmpharmacy.auth.AuthenticatedPharmacyUser;
import java.math.BigDecimal;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

/** PR471 online-order foundation. Every employee-created order is assigned to the authenticated active branch. */
@RestController
@RequestMapping("/api/v1/pharmacy/online-orders")
public class PharmacyOnlineOrderController {
    private final JdbcTemplate db;
    public PharmacyOnlineOrderController(JdbcTemplate db) { this.db=db; }

    @GetMapping
    public List<Map<String,Object>> list(@RequestParam(required=false) String status) {
        String state=status==null?"":status.trim().toUpperCase(Locale.ROOT);
        return db.queryForList("SELECT o.*,COUNT(l.id) line_count,COALESCE(SUM(l.quantity*l.unit_price),0) order_value FROM pharmacy_online_orders o LEFT JOIN pharmacy_online_order_lines l ON l.order_id=o.id WHERE (?='' OR o.status=?) GROUP BY o.id ORDER BY o.created_at DESC,o.id DESC",state,state);
    }

    @GetMapping("/{id}")
    public Map<String,Object> detail(@PathVariable long id) {
        Map<String,Object> order=one(id);
        order.put("lines",db.queryForList("SELECT l.*,m.sku,m.medicine_name FROM pharmacy_online_order_lines l JOIN pharmacy_medicines m ON m.id=l.medicine_id WHERE l.order_id=? ORDER BY l.id",id));
        return order;
    }

    @PostMapping
    @Transactional
    public Map<String,Object> create(@RequestBody Map<String,Object> body) {
        Object raw=body.get("lines");
        if(!(raw instanceof List<?>)) bad("Add at least one product to the online order.");
        List<?> lines=(List<?>)raw;
        if(lines.isEmpty()) bad("Add at least one product to the online order.");
        long branch=db.queryForObject("SELECT NULLIF(current_setting('dlm.active_branch_id',TRUE),'')::BIGINT",Long.class);
        Long customer=body.get("customerId")==null?null:number(body.get("customerId"),"customerId");
        if(customer!=null&&!exists("SELECT COUNT(*) FROM pharmacy_customers WHERE id=? AND active=TRUE",customer)) bad("Customer is inactive or unavailable.");
        String orderNo="ON-"+UUID.randomUUID().toString().substring(0,12).toUpperCase(Locale.ROOT);
        AuthenticatedPharmacyUser user=SecurityContextHolder.getContext().getAuthentication()!=null && SecurityContextHolder.getContext().getAuthentication().getPrincipal() instanceof AuthenticatedPharmacyUser u?u:null;
        long id=db.queryForObject("INSERT INTO pharmacy_online_orders(branch_id,order_number,customer_id,order_source,customer_name,customer_phone,delivery_address,notes,created_by,assigned_at) VALUES(?,?,?,'EMPLOYEE',?,?,?,?,?,CURRENT_TIMESTAMP) RETURNING id",Long.class,branch,orderNo,customer,text(body,"customerName"),text(body,"customerPhone"),text(body,"deliveryAddress"),text(body,"notes"),user==null?null:user.id());
        for(Object item:lines) {
            if(!(item instanceof Map<?,?>)) bad("Invalid online order line.");
            Map<?,?> line=(Map<?,?>)item;
            long medicine=number(line.get("medicineId"),"medicineId");
            BigDecimal quantity=decimal(line.get("quantity"),"quantity");
            BigDecimal price=line.get("unitPrice")==null?BigDecimal.ZERO:decimal(line.get("unitPrice"),"unitPrice");
            if(quantity.signum()<=0||price.signum()<0) bad("Order quantity must be positive and price cannot be negative.");
            db.update("INSERT INTO pharmacy_online_order_lines(order_id,medicine_id,quantity,unit_price,notes) VALUES(?,?,?,?,?)",id,medicine,quantity,price,text(line,"notes"));
        }
        return detail(id);
    }

    @PutMapping("/{id}/status")
    @Transactional
    public Map<String,Object> status(@PathVariable long id,@RequestBody Map<String,Object> body) {
        String next=text(body,"status").toUpperCase(Locale.ROOT);
        if(!Set.of("PLACED","CONFIRMED","READY","DISPATCHED","COMPLETED","CANCELLED").contains(next)) bad("Unsupported online order status.");
        Map<String,Object> current=one(id);
        String previous=String.valueOf(current.get("status"));
        Map<String,Set<String>> transitions=Map.of(
            "DRAFT",Set.of("PLACED","CANCELLED"),"PLACED",Set.of("CONFIRMED","CANCELLED"),
            "CONFIRMED",Set.of("READY","CANCELLED"),"READY",Set.of("DISPATCHED","COMPLETED","CANCELLED"),
            "DISPATCHED",Set.of("COMPLETED"),"COMPLETED",Set.of(),"CANCELLED",Set.of());
        if(!transitions.getOrDefault(previous,Set.of()).contains(next)) bad("Invalid online order status transition.");
        db.update("UPDATE pharmacy_online_orders SET status=?,updated_at=CURRENT_TIMESTAMP WHERE id=?",next,id);
        return detail(id);
    }

    private Map<String,Object> one(long id) {
        List<Map<String,Object>> rows=db.queryForList("SELECT * FROM pharmacy_online_orders WHERE id=?",id);
        if(rows.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Online order not found.");
        return rows.get(0);
    }
    private boolean exists(String sql,Object... args){return db.queryForObject(sql,Integer.class,args)>0;}
    private static long number(Object v,String field){try{return Long.parseLong(String.valueOf(v));}catch(Exception e){bad(field+" is required.");return 0;}}
    private static BigDecimal decimal(Object v,String field){try{return new BigDecimal(String.valueOf(v));}catch(Exception e){bad(field+" must be numeric.");return BigDecimal.ZERO;}}
    private static String text(Map<?,?> m,String key){Object v=m.get(key);return v==null?"":String.valueOf(v).trim();}
    private static void bad(String message){throw new ResponseStatusException(HttpStatus.BAD_REQUEST,message);}
}
