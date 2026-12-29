package org.locadora.locadora_api.model;

public enum Perfil {
    ADMIN, GESTOR, OPERADOR;

    public boolean podeDarDesconto() {
        return this != OPERADOR;
    }
}
