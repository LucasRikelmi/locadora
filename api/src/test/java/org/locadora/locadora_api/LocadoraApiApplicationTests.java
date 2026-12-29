package org.locadora.locadora_api;

import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.Import;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest
@Import(PostgresDeTeste.class)
class LocadoraApiApplicationTests {

	@Test
	void contextLoads() {
	}

}
