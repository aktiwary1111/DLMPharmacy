package com.dlmpharmacy.pharmacy;

import com.dlmpharmacy.core.AuthorizationService;
import jakarta.servlet.http.HttpServletRequest;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.Date;
import java.time.LocalDate;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

/**
 * PR388 accounting foundation. Journal posting is atomic and balanced; posted
 * entries are not edited in place. Corrections must be represented by reversals.
 */
@RestController
@RequestMapping("/api/v1/pharmacy/accounting")
public class PharmacyAccountingController {
    private static final BigDecimal ZERO = new BigDecimal("0.00");
    private final JdbcTemplate db;
    private final AuthorizationService authorization;

    public PharmacyAccountingController(JdbcTemplate db, AuthorizationService authorization) {
        this.db = db;
        this.authorization = authorization;
    }

    @GetMapping("/accounts")
    public List<Map<String,Object>> accounts(HttpServletRequest request) {
        authorizeRead(request);
        return db.queryForList("SELECT id,account_code,account_name,account_type,normal_balance,is_control_account,is_system_account,active FROM pharmacy_accounts WHERE active=TRUE AND (business_id IS NULL OR business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT) ORDER BY account_code");
    }

    @GetMapping("/journals")
    public List<Map<String,Object>> journals(@RequestParam(required=false) String from,
                                              @RequestParam(required=false) String to,
                                              HttpServletRequest request) {
        long branch = authorizeRead(request);
        LocalDate start = from == null || from.isBlank() ? LocalDate.now().withDayOfMonth(1) : parseDate(from);
        LocalDate end = to == null || to.isBlank() ? LocalDate.now() : parseDate(to);
        if (end.isBefore(start)) bad("Journal end date cannot be before start date.");
        return db.queryForList("""
            SELECT j.id,j.journal_number,j.journal_date,j.source_type,j.source_id,j.description,j.status,
                   COALESCE(SUM(l.debit),0) debit_total,COALESCE(SUM(l.credit),0) credit_total
            FROM pharmacy_journal_entries j LEFT JOIN pharmacy_journal_lines l ON l.journal_id=j.id
            WHERE j.branch_id=? AND j.journal_date BETWEEN ? AND ?
            GROUP BY j.id ORDER BY j.journal_date DESC,j.id DESC
            """, branch, Date.valueOf(start), Date.valueOf(end));
    }

    @GetMapping("/journals/{id}")
    public Map<String,Object> journal(@PathVariable long id, HttpServletRequest request) {
        long branch = authorizeRead(request);
        List<Map<String,Object>> rows = db.queryForList("SELECT * FROM pharmacy_journal_entries WHERE id=? AND branch_id=?", id, branch);
        if (rows.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Journal entry not found.");
        Map<String,Object> result = rows.get(0);
        result.put("lines", db.queryForList("""
            SELECT l.id,l.line_number,l.account_id,a.account_code,a.account_name,l.line_description,l.debit,l.credit
            FROM pharmacy_journal_lines l JOIN pharmacy_accounts a ON a.id=l.account_id
            WHERE l.journal_id=? ORDER BY l.line_number
            """, id));
        return result;
    }

    @GetMapping("/trial-balance")
    public Map<String,Object> trialBalance(@RequestParam(required=false) String asOf,
                                           HttpServletRequest request) {
        long branch = authorizeRead(request);
        LocalDate date = asOf == null || asOf.isBlank() ? LocalDate.now() : parseDate(asOf);
        List<Map<String,Object>> rows = db.queryForList("""
            SELECT a.id,a.account_code,a.account_name,a.account_type,a.normal_balance,
                   COALESCE(SUM(l.debit) FILTER (WHERE j.id IS NOT NULL),0) total_debit,COALESCE(SUM(l.credit) FILTER (WHERE j.id IS NOT NULL),0) total_credit,
                   COALESCE(SUM(l.debit-l.credit) FILTER (WHERE j.id IS NOT NULL),0) balance
            FROM pharmacy_accounts a
            LEFT JOIN pharmacy_journal_lines l ON l.account_id=a.id
            LEFT JOIN pharmacy_journal_entries j ON j.id=l.journal_id AND j.branch_id=? AND j.status IN ('POSTED','REVERSED') AND j.journal_date<=?
            WHERE a.active=TRUE AND (a.business_id IS NULL OR a.business_id=NULLIF(current_setting('dlm.active_business_id',TRUE),'')::BIGINT)
            GROUP BY a.id ORDER BY a.account_code
            """, branch, Date.valueOf(date));
        BigDecimal debit = ZERO, credit = ZERO;
        for (Map<String,Object> row : rows) {
            BigDecimal net = money((BigDecimal)row.get("balance"));
            BigDecimal debitBalance = net.signum()>0 ? net : ZERO;
            BigDecimal creditBalance = net.signum()<0 ? net.abs() : ZERO;
            row.put("debit_balance", debitBalance);
            row.put("credit_balance", creditBalance);
            debit = debit.add(debitBalance);
            credit = credit.add(creditBalance);
        }
        Map<String,Object> result = new LinkedHashMap<>();
        result.put("asOf", date.toString()); result.put("accounts", rows);
        result.put("totalDebit", money(debit)); result.put("totalCredit", money(credit));
        result.put("balanced", money(debit).compareTo(money(credit))==0);
        return result;
    }


    @GetMapping("/accounts/{accountId}/ledger")
    public List<Map<String,Object>> accountLedger(@PathVariable long accountId,
                                                   @RequestParam(required=false) String from,
                                                   @RequestParam(required=false) String to,
                                                   HttpServletRequest request) {
        long branch=authorizeRead(request);
        LocalDate start=from==null||from.isBlank()?LocalDate.of(2000,1,1):parseDate(from);
        LocalDate end=to==null||to.isBlank()?LocalDate.now():parseDate(to);
        if(end.isBefore(start)) bad("Ledger end date cannot be before start date.");
        if(!Boolean.TRUE.equals(db.query("SELECT active FROM pharmacy_accounts WHERE id=?",rs->rs.next()?rs.getBoolean(1):null,accountId)))
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Account not found.");
        return db.queryForList("""
            SELECT j.journal_date,j.journal_number,j.source_type,j.description journal_description,
                   l.line_description,l.debit,l.credit,j.status
            FROM pharmacy_journal_lines l JOIN pharmacy_journal_entries j ON j.id=l.journal_id
            WHERE l.account_id=? AND j.branch_id=? AND j.journal_date BETWEEN ? AND ?
            ORDER BY j.journal_date,j.id,l.line_number
            """,accountId,branch,Date.valueOf(start),Date.valueOf(end));
    }

    @PostMapping("/journals/{id}/reverse")
    @Transactional
    public Map<String,Object> reverseJournal(@PathVariable long id,@RequestBody Map<String,Object> body,
                                             HttpServletRequest request) {
        authorization.requireOperation(request,"ACCOUNTING","UPDATE");
        long branch=authorization.activeBranch(request);
        authorization.requireBranchOperate(request,branch);
        String reason=text(body.get("reason"));
        if(reason.isBlank()) bad("A reason is required to reverse a journal.");
        Map<String,Object> original;
        try { original=db.queryForMap("SELECT * FROM pharmacy_journal_entries WHERE id=? AND branch_id=? FOR UPDATE",id,branch); }
        catch(org.springframework.dao.EmptyResultDataAccessException ex) { throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Journal entry not found."); }
        if("REVERSED".equals(original.get("status"))) bad("This journal has already been reversed.");
        if("REVERSAL".equals(original.get("source_type"))) bad("A reversal journal cannot itself be reversed.");
        List<Map<String,Object>> lines=db.queryForList("SELECT * FROM pharmacy_journal_lines WHERE journal_id=? ORDER BY line_number",id);
        if(lines.size()<2) bad("The original journal has no valid lines to reverse.");
        UUID actor=authorization.userId(request);
        String number="JVR-"+UUID.randomUUID().toString().substring(0,10).toUpperCase(Locale.ROOT);
        long reversalId=db.queryForObject("""
            INSERT INTO pharmacy_journal_entries(journal_number,journal_date,source_type,source_id,description,status,reversal_of,created_by,branch_id)
            VALUES(?,CURRENT_DATE,'REVERSAL',?,?, 'POSTED',?,?,?) RETURNING id
            """,Long.class,number,id,"Reversal of "+original.get("journal_number")+": "+reason,id,actor,branch);
        int lineNo=0;
        for(Map<String,Object> line:lines) db.update("""
            INSERT INTO pharmacy_journal_lines(journal_id,line_number,account_id,line_description,debit,credit)
            VALUES(?,?,?,?,?,?)
            """,reversalId,++lineNo,line.get("account_id"),"Reversal: "+reason,line.get("credit"),line.get("debit"));
        db.update("UPDATE pharmacy_journal_entries SET status='REVERSED' WHERE id=?",id);
        db.update("INSERT INTO pharmacy_accounting_audit(journal_id,action,actor_id,details) VALUES(?,'REVERSED',?,?::jsonb)",
            id,actor,"{\"reversalJournalId\":"+reversalId+",\"reason\":\""+reason.replace("\\","\\\\").replace("\"","\\\"")+"\"}");
        return journal(reversalId,request);
    }

    @PostMapping("/journals")
    @Transactional
    public Map<String,Object> postManualJournal(@RequestBody Map<String,Object> requestBody,
                                                 HttpServletRequest request) {
        authorization.requireOperation(request,"ACCOUNTING","CREATE");
        long branch = authorization.activeBranch(request);
        authorization.requireBranchOperate(request,branch);
        String description = text(requestBody.get("description"));
        if (description.isBlank()) bad("Journal description is required.");
        if (description.length()>500) bad("Journal description cannot exceed 500 characters.");
        LocalDate date = requestBody.get("journalDate") == null || text(requestBody.get("journalDate")).isBlank()
            ? LocalDate.now() : parseDate(text(requestBody.get("journalDate")));
        Object rawLines = requestBody.get("lines");
        if (!(rawLines instanceof List<?>)) bad("A journal must contain at least two lines.");
        List<?> lines=(List<?>)rawLines;
        if (lines.size()<2) bad("A journal must contain at least two lines.");
        if (lines.size()>100) bad("A journal cannot contain more than 100 lines.");
        BigDecimal debitTotal=ZERO, creditTotal=ZERO;
        List<JournalLine> validated = new ArrayList<>();
        int lineNo=0;
        for (Object raw : lines) {
            if (!(raw instanceof Map<?,?>)) bad("Invalid journal line.");
            Map<?,?> line=(Map<?,?>)raw;
            long accountId = number(line.get("accountId"));
            BigDecimal debit = amount(line.get("debit"));
            BigDecimal credit = amount(line.get("credit"));
            if (debit.signum()<0 || credit.signum()<0 || (debit.signum()>0)==(credit.signum()>0))
                bad("Each journal line must contain either a positive debit or a positive credit, never both.");
            Boolean active = db.query("SELECT active FROM pharmacy_accounts WHERE id=?", rs -> rs.next()?rs.getBoolean(1):null, accountId);
            if (!Boolean.TRUE.equals(active)) bad("A selected account is inactive or does not exist: "+accountId);
            debitTotal=debitTotal.add(debit); creditTotal=creditTotal.add(credit);
            validated.add(new JournalLine(++lineNo,accountId,text(line.get("description")),debit,credit));
        }
        if (debitTotal.signum()<=0 || debitTotal.compareTo(creditTotal)!=0)
            bad("Journal is not balanced. Total debit and total credit must be equal and greater than zero.");
        String journalNo="JV-"+UUID.randomUUID().toString().substring(0,12).toUpperCase(Locale.ROOT);
        UUID actor=authorization.userId(request);
        long id=db.queryForObject("""
            INSERT INTO pharmacy_journal_entries(journal_number,journal_date,source_type,description,status,created_by,branch_id)
            VALUES(?,?, 'MANUAL', ?, 'POSTED', ?, ?) RETURNING id
            """,Long.class,journalNo,Date.valueOf(date),description,actor,branch);
        for (JournalLine line : validated) {
            db.update("""
                INSERT INTO pharmacy_journal_lines(journal_id,line_number,account_id,line_description,debit,credit)
                VALUES(?,?,?,?,?,?)
                """,id,line.lineNo(),line.accountId(),line.description(),line.debit(),line.credit());
        }
        db.update("INSERT INTO pharmacy_accounting_audit(journal_id,action,actor_id,details) VALUES(?,'POSTED',?,?::jsonb)",
            id,actor,"{\"sourceType\":\"MANUAL\",\"debitTotal\":\""+money(debitTotal)+"\",\"creditTotal\":\""+money(creditTotal)+"\"}");
        return journal(id,request);
    }

    private long authorizeRead(HttpServletRequest request) {
        authorization.requirePage(request,"ACCOUNTING");
        return authorization.activeBranch(request);
    }
    private static LocalDate parseDate(String value) { try { return LocalDate.parse(value); } catch(Exception ex) { bad("Date must use YYYY-MM-DD format."); return null; } }
    private static BigDecimal amount(Object value) { try { return value==null?ZERO:new BigDecimal(value.toString()).setScale(2,RoundingMode.HALF_UP); } catch(Exception ex) { bad("Journal amounts must be valid numbers."); return ZERO; } }
    private static BigDecimal money(BigDecimal value) { return (value==null?ZERO:value).setScale(2,RoundingMode.HALF_UP); }
    private static long number(Object value) { try { return Long.parseLong(String.valueOf(value)); } catch(Exception ex) { bad("A valid account must be selected for every journal line."); return 0; } }
    private static String text(Object value) { return value==null?"":value.toString().trim(); }
    private static void bad(String message) { throw new ResponseStatusException(HttpStatus.BAD_REQUEST,message); }
    private record JournalLine(int lineNo,long accountId,String description,BigDecimal debit,BigDecimal credit) {}
}
