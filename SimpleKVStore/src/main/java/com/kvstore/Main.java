package com.kvstore;

import com.kvstore.cli.CliRepl;
import com.kvstore.config.Config;
import com.kvstore.server.KvStoreServer;
import com.kvstore.storage.lsm.LSMTree;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class Main {

    private static final Logger log = LoggerFactory.getLogger(Main.class);

    public static void main(String[] args) throws Exception {
        Config config = Config.builder().build();
        LSMTree engine = new LSMTree(config);
        KvStoreServer server = new KvStoreServer(engine, config);
        server.start(config.getServerPort());

        Runtime.getRuntime().addShutdownHook(new Thread(() -> {
            log.info("Shutdown hook triggered");
            server.stop();
        }));

        if (args.length > 0 && "--cli".equals(args[0])) {
            new CliRepl("http://localhost:" + config.getServerPort()).run();
            server.stop();
        }
    }
}
