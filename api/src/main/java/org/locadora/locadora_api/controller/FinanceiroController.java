package org.locadora.locadora_api.controller;

import org.locadora.locadora_api.service.FinanceiroService;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/financeiro")
public class FinanceiroController {

    private final FinanceiroService service;

    public FinanceiroController(FinanceiroService service) {
        this.service = service;
    }

    @GetMapping
    public FinanceiroService.Resumo resumir(@RequestParam(defaultValue = "6") int meses) {
        return service.resumir(meses, LocalDate.now());
    }

    @GetMapping("/movimentos")
    public List<FinanceiroService.Movimento> movimentos(@RequestParam LocalDate de, @RequestParam LocalDate ate) {
        return service.movimentos(de, ate);
    }
}
